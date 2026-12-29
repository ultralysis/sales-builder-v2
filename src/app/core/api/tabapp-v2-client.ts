import { inject, Service } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { catchError, map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url';
import { ApiError, ApiFailure } from './api-error';
import {
  Envelope,
  LevelItemsQuery,
  LevelItemsResult,
  ProjectConfig,
  SaveStoryResult,
  StickersResult,
  StorySave,
  StoresQuery,
  StoresResult,
  StoreWeeksQuery,
  StoreWeeksResult,
  TerritoriesResult,
} from './tabapp-v2.types';

/** A list is sent as repeated `name[]=` parameters, which PHP reads as an array, in the order given. */
type Inputs = Record<string, string | number | readonly string[] | undefined>;

/**
 * Calls the comphp tabappv2 resources.
 *
 * Every input goes in the URL, in a fixed order, because comphp's response cache is keyed on the URL alone.
 * Redirects are not followed: comphp answers a request without a session with a 302 to the portal,
 * which the fetch backend reports as an opaque redirect.
 */
@Service()
export class TabappV2Client {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /**
   * The first request of every visit. VeryFirstRequest makes comphp re-read pm_config instead of its
   * Redis copy (as the legacy Sales Builder's first request does), so settings saved in
   * project-manager apply on the next opening; later requests reuse the refreshed cache.
   */
  projectConfig(projectId: string): Observable<ProjectConfig> {
    return this.get<ProjectConfig>('ProjectConfig', projectId, { VeryFirstRequest: 'true' });
  }

  territories(projectId: string): Observable<TerritoriesResult> {
    return this.get<TerritoriesResult>('Territories', projectId, {});
  }

  stores(projectId: string, query: StoresQuery): Observable<StoresResult> {
    return this.get<StoresResult>('Stores', projectId, {
      customer: query.customer,
      q: query.q,
      territory: query.territory,
    });
  }

  /** A store's latest 52 weeks of sales, for the whole store or for items of one chart level. */
  storeWeeks(projectId: string, query: StoreWeeksQuery): Observable<StoreWeeksResult> {
    return this.get<StoreWeeksResult>('StoreWeeks', projectId, {
      customer: query.customer,
      store: query.store,
      level: query.level,
      'items[]': query.level === undefined ? undefined : query.items,
    });
  }

  /**
   * The items of a chart level the store sold in those weeks, with their sales per week, highest value first.
   * `weekly` changes the URL, so comphp never answers with a list it cached before the weekly sales existed.
   */
  levelItems(projectId: string, query: LevelItemsQuery): Observable<LevelItemsResult> {
    return this.get<LevelItemsResult>('LevelItems', projectId, {
      customer: query.customer,
      level: query.level,
      store: query.store,
      weekly: 1,
    });
  }

  /** The stickers Step 3 offers, with the uploaded images in the answer. */
  stickers(projectId: string): Observable<StickersResult> {
    return this.get<StickersResult>('Stickers', projectId, {});
  }

  /**
   * Saves a finished story. The story ID and revision go in the URL, which is all comphp's response
   * cache keys on, so a cached answer can only be for this very save; the texts go in a JSON body.
   */
  saveStory(
    projectId: string,
    story: StorySave,
    storyId: string,
    revision: number,
  ): Observable<SaveStoryResult> {
    return this.request<SaveStoryResult>(
      'POST',
      'SaveStory',
      projectId,
      { storyId, revision },
      JSON.stringify(story),
    );
  }

  private get<T>(resource: string, projectId: string, inputs: Inputs): Observable<T> {
    return this.request<T>('GET', resource, projectId, inputs);
  }

  private request<T>(
    method: 'GET' | 'POST',
    resource: string,
    projectId: string,
    inputs: Inputs,
    body?: string,
  ): Observable<T> {
    let params = new HttpParams()
      .set('destination', `tabappv2\\${resource}`)
      .set('projectType', 'sales-builder')
      .set('v', 'v4')
      .set('projectID', projectId);
    for (const name of Object.keys(inputs).sort()) {
      const value = inputs[name];
      if (Array.isArray(value)) {
        for (const item of value) params = params.append(name, item);
      } else if (value !== undefined && value !== '') {
        params = params.set(name, String(value));
      }
    }

    const options = {
      params,
      responseType: 'text' as const,
      redirect: 'manual' as const,
      credentials: 'same-origin' as const,
    };
    const response =
      method === 'GET'
        ? this.http.get(this.baseUrl, options)
        : this.http.post(this.baseUrl, body ?? '', {
            ...options,
            headers: { 'Content-Type': 'application/json' },
          });
    return response.pipe(
      map((text) => unwrap<T>(parseEnvelope<T>(text) ?? fail(errorFromPage(text)))),
      catchError((error: unknown) => throwError(() => toFailure(error))),
    );
  }
}

function parseEnvelope<T>(body: unknown): Envelope<T> | null {
  if (typeof body !== 'string') return null;
  const parsed = parseJson(body);
  return isEnvelope<T>(parsed) ? parsed : null;
}

/**
 * A successful response that is not an envelope: comphp's injection filter page ("Invalid Input: <param> = ..."),
 * comphp's own JSON answers, a whole HTML page (the portal's sign-in page, when a proxy followed the sign-in
 * redirect), or any other text, such as comphp's "Class not found" or a PHP error, which is a server failure.
 */
function errorFromPage(body: string): ApiError {
  const blocked = /^Invalid Input: ([\w>-]+) =/.exec(body);
  if (blocked) {
    return {
      kind: 'validation',
      message: 'The text contains words that cannot be searched.',
      param: blocked[1],
    };
  }
  const json = parseJson(body);
  if (json !== undefined) {
    // comphp's own answers: {"access":"maintainance"} while a project is updated, {"customErrors":...} after a crash.
    return isRecord(json) && json['access'] === 'maintainance'
      ? { kind: 'server', message: 'This project is being updated. Please try again later.' }
      : { kind: 'server' };
  }
  return isHtmlDocument(body) ? { kind: 'unauthenticated' } : { kind: 'server' };
}

/** A whole page, starting with a doctype or an html element; PHP's error snippets (`<br />...`) are not. */
function isHtmlDocument(body: string): boolean {
  return /^\s*<(!doctype\s+html|html[\s>])/i.test(body);
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isEnvelope<T>(value: unknown): value is Envelope<T> {
  return isRecord(value) && typeof value['ok'] === 'boolean';
}

function unwrap<T>(envelope: Envelope<T>): T {
  if (envelope.ok) return envelope.data;
  return fail(errorFromEnvelope(envelope.error));
}

function errorFromEnvelope(error: {
  code: string;
  message?: string;
  param?: string;
  setting?: string;
}): ApiError {
  const message = error.message ?? '';
  switch (error.code) {
    case 'VALIDATION':
      return error.param === undefined
        ? { kind: 'validation', message }
        : { kind: 'validation', message, param: error.param };
    case 'PROJECT_NOT_FOUND':
      return { kind: 'projectNotFound', message };
    case 'CONFIG_INVALID':
      return error.setting === undefined
        ? { kind: 'configInvalid', message }
        : { kind: 'configInvalid', message, setting: error.setting };
    default:
      return { kind: 'server', message };
  }
}

function toFailure(error: unknown): ApiFailure {
  if (error instanceof ApiFailure) return error;
  if (error instanceof HttpErrorResponse) {
    if (error.responseType === 'opaqueredirect') return new ApiFailure({ kind: 'unauthenticated' });
    if (error.status === 0) return new ApiFailure({ kind: 'network' });
    const envelope = parseEnvelope<unknown>(error.error);
    if (envelope && !envelope.ok) return new ApiFailure(errorFromEnvelope(envelope.error));
    return new ApiFailure({ kind: 'server' });
  }
  return new ApiFailure({ kind: 'server' });
}

function fail(error: ApiError): never {
  throw new ApiFailure(error);
}
