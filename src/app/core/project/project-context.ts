import { computed, DOCUMENT, inject, Service, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiError, apiErrorOf } from '../api/api-error';
import { TabappV2Client } from '../api/tabapp-v2-client';
import { ProjectConfig } from '../api/tabapp-v2.types';

export type ProjectState =
  | { status: 'missingLink' }
  | { status: 'loading' }
  | { status: 'ready'; config: ProjectConfig }
  | { status: 'error'; error: ApiError };

/**
 * The project the app was opened for: the projectID from the page URL and its configuration.
 * projectID is read once from the real query string (routing uses the hash) and kept exactly as given.
 */
@Service()
export class ProjectContext {
  private readonly client = inject(TabappV2Client);

  readonly projectId = computed(() => readProjectId(this.search));

  private readonly search = inject(DOCUMENT).location.search;

  private readonly configResource = rxResource({
    params: () => this.projectId() ?? undefined,
    stream: ({ params }) => this.client.projectConfig(params),
  });

  /** Set when any request reports that the session has ended; nothing is retried after that. */
  private readonly sessionEnded = signal(false);

  readonly state = computed<ProjectState>(() => {
    if (this.projectId() === null) return { status: 'missingLink' };
    if (this.sessionEnded()) return { status: 'error', error: { kind: 'unauthenticated' } };
    if (this.configResource.hasValue()) return { status: 'ready', config: this.configResource.value() };
    const error = this.configResource.error();
    if (error) return { status: 'error', error: apiErrorOf(error) };
    return { status: 'loading' };
  });

  /** Called by a step whose request was rejected as unauthenticated: the app replaces the step with the sign-in message. */
  reportSessionEnded(): void {
    this.sessionEnded.set(true);
  }

  /** The configuration once loaded, otherwise null. */
  readonly config = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.config : null;
  });

  /** Asks for the configuration again, for "Try again". */
  retry(): void {
    this.configResource.reload();
  }
}

/** Reads projectID without turning "+" into a space, since encrypted IDs are base64. */
function readProjectId(search: string): string | null {
  for (const pair of search.replace(/^\?/, '').split('&')) {
    const separator = pair.indexOf('=');
    if (separator > 0 && pair.slice(0, separator) === 'projectID') {
      const id = safeDecode(pair.slice(separator + 1)).trim();
      return id === '' ? null : id;
    }
  }
  return null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
