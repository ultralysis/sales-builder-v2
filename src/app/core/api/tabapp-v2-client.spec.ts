import { TestBed } from '@angular/core/testing';
import { HttpBackend, HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, Observable, throwError } from 'rxjs';
import { ApiFailure } from './api-error';
import { TabappV2Client } from './tabapp-v2-client';

const PROJECT = 'MHJzNTM3TVkvblFk+Ojq3EXO84yUmml/DViFzcQlr==';

function setUp() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    client: TestBed.inject(TabappV2Client),
    http: TestBed.inject(HttpTestingController),
  };
}

async function failureOf(promise: Promise<unknown>): Promise<ApiFailure> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiFailure) return error;
    throw error;
  }
  throw new Error('Expected the request to fail');
}

describe('TabappV2Client', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('requests the project configuration with the fixed parameters first', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.projectConfig(PROJECT));

    const req = http.expectOne(() => true);
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).toBe(
      '/comphp/index.php?destination=tabappv2%5CProjectConfig&projectType=sales-builder&v=v4' +
        '&projectID=MHJzNTM3TVkvblFk%2BOjq3EXO84yUmml/DViFzcQlr==&VeryFirstRequest=true',
    );
    expect(req.request.redirect).toBe('manual');
    req.flush(JSON.stringify({ ok: true, data: { projectName: 'Ferrero Master' } }));

    expect(await result).toEqual({ projectName: 'Ferrero Master' });
  });

  it('asks comphp to re-read the project settings only on the project configuration request', async () => {
    const { client, http } = setUp();

    const territories = firstValueFrom(client.territories(PROJECT));
    const territoriesReq = http.expectOne(() => true);
    expect(territoriesReq.request.params.has('VeryFirstRequest')).toBe(false);
    territoriesReq.flush(JSON.stringify({ ok: true, data: { territories: [], customers: [] } }));
    await territories;

    const stores = firstValueFrom(client.stores(PROJECT, { territory: 'RDM23010' }));
    const storesReq = http.expectOne(() => true);
    expect(storesReq.request.params.has('VeryFirstRequest')).toBe(false);
    storesReq.flush(
      JSON.stringify({ ok: true, data: { stores: [], customers: [], truncated: false } }),
    );
    await stores;
  });

  it('sends store inputs in alphabetical order after the fixed parameters and skips empty ones', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(
      client.stores(PROJECT, { territory: 'RDM23010', q: 'leeds', customer: 3 }),
    );
    const req = http.expectOne(() => true);
    expect(req.request.urlWithParams).toMatch(
      /destination=tabappv2%5CStores&projectType=sales-builder&v=v4&projectID=[^&]+&customer=3&q=leeds&territory=RDM23010$/,
    );
    req.flush(JSON.stringify({ ok: true, data: { stores: [], customers: [], truncated: false } }));
    await result;

    const second = firstValueFrom(
      client.stores(PROJECT, { territory: undefined, q: undefined, customer: undefined }),
    );
    const req2 = http.expectOne(() => true);
    expect(req2.request.urlWithParams).toMatch(/projectID=[^&]+$/);
    req2.flush(JSON.stringify({ ok: true, data: { stores: [], customers: [], truncated: false } }));
    await second;
  });

  it('maps a validation envelope to a validation failure naming the parameter', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.stores(PROJECT, { territory: 'XYZ' }));
    http
      .expectOne(() => true)
      .flush(
        JSON.stringify({
          ok: false,
          error: { code: 'VALIDATION', message: 'Unknown territory', param: 'territory' },
        }),
        { status: 400, statusText: 'Bad Request' },
      );

    const failure = await failureOf(result);
    expect(failure.error).toEqual({
      kind: 'validation',
      message: 'Unknown territory',
      param: 'territory',
    });
  });

  it('reads the error from the body even when a cache replay answers with status 200', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush(
        JSON.stringify({
          ok: false,
          error: { code: 'PROJECT_NOT_FOUND', message: 'No such project' },
        }),
      );

    expect((await failureOf(result)).error).toEqual({
      kind: 'projectNotFound',
      message: 'No such project',
    });
  });

  it('maps a configuration error with the missing setting', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush(
        JSON.stringify({
          ok: false,
          error: {
            code: 'CONFIG_INVALID',
            message: 'No chart levels',
            setting: 'level_to_chart_settings',
          },
        }),
        { status: 500, statusText: 'Server Error' },
      );

    expect((await failureOf(result)).error).toEqual({
      kind: 'configInvalid',
      message: 'No chart levels',
      setting: 'level_to_chart_settings',
    });
  });

  it('maps a server envelope and a non-JSON error body to a server failure', async () => {
    const { client, http } = setUp();
    const first = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush(
        JSON.stringify({ ok: false, error: { code: 'SERVER', message: 'Database unavailable' } }),
        { status: 500, statusText: 'Server Error' },
      );
    expect((await failureOf(first)).error).toEqual({
      kind: 'server',
      message: 'Database unavailable',
    });

    const second = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).flush('Fatal error', { status: 500, statusText: 'Server Error' });
    expect((await failureOf(second)).error.kind).toBe('server');
  });

  it('treats a successful response that is a whole HTML page (a sign-in page) as a lost session', async () => {
    const { client, http } = setUp();
    const doctype = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).flush('<!DOCTYPE html><html><body>Sign in</body></html>');
    expect((await failureOf(doctype)).error).toEqual({ kind: 'unauthenticated' });

    const bare = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush('\n  <HTML lang="en"><head><title>Login</title></head></HTML>');
    expect((await failureOf(bare)).error).toEqual({ kind: 'unauthenticated' });
  });

  it('treats other successful text that is not JSON as a server failure', async () => {
    const { client, http } = setUp();
    const missingClass = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).flush('Class not found');
    expect((await failureOf(missingClass)).error).toEqual({ kind: 'server' });

    const phpError = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush('<br />\n<b>Fatal error</b>:  Uncaught Error in /comphp/index.php on line 9<br />');
    expect((await failureOf(phpError)).error).toEqual({ kind: 'server' });

    const empty = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).flush('');
    expect((await failureOf(empty)).error).toEqual({ kind: 'server' });
  });

  it("maps comphp's injection filter page to a validation failure for the named parameter", async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.stores(PROJECT, { q: 'stoke or trent' }));
    http.expectOne(() => true).flush("Invalid Input: q = <font color='red'>stoke or trent</font>");

    expect((await failureOf(result)).error).toEqual({
      kind: 'validation',
      message: 'The text contains words that cannot be searched.',
      param: 'q',
    });
  });

  it("maps comphp's own JSON error and maintenance answers to server failures", async () => {
    const { client, http } = setUp();
    const crashed = firstValueFrom(client.projectConfig(PROJECT));
    http
      .expectOne(() => true)
      .flush(JSON.stringify({ customErrors: { displayMessage: 'Something went wrong' } }));
    expect((await failureOf(crashed)).error.kind).toBe('server');

    const maintenance = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).flush(JSON.stringify({ access: 'maintainance' }));
    expect((await failureOf(maintenance)).error).toEqual({
      kind: 'server',
      message: 'This project is being updated. Please try again later.',
    });
  });

  it('maps a network failure to a network error', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.projectConfig(PROJECT));
    http.expectOne(() => true).error(new ProgressEvent('error'), { status: 0, statusText: '' });

    expect((await failureOf(result)).error).toEqual({ kind: 'network' });
  });
});

describe('TabappV2Client with a redirecting backend', () => {
  it('maps the sign-in redirect (an opaque redirect) to a lost session', async () => {
    class RedirectingBackend implements HttpBackend {
      handle(): Observable<never> {
        return throwError(
          () =>
            new HttpErrorResponse({ status: 0, statusText: '', responseType: 'opaqueredirect' }),
        );
      }
    }
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: HttpBackend, useClass: RedirectingBackend }],
    });
    const client = TestBed.inject(TabappV2Client);

    expect((await failureOf(firstValueFrom(client.projectConfig(PROJECT)))).error).toEqual({
      kind: 'unauthenticated',
    });
  });

  it("requests a store's weeks for the whole store, with the inputs in a fixed order", async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.storeWeeks(PROJECT, { customer: 2, store: '4740' }));

    const req = http.expectOne(() => true);
    expect(req.request.urlWithParams).toBe(
      '/comphp/index.php?destination=tabappv2%5CStoreWeeks&projectType=sales-builder&v=v4' +
        '&projectID=MHJzNTM3TVkvblFk%2BOjq3EXO84yUmml/DViFzcQlr==&customer=2&store=4740',
    );
    const weeks = [{ year: 2026, week: 1, endDate: '2026-01-02', value: 10, units: 2 }];
    req.flush(JSON.stringify({ ok: true, data: { weeks } }));

    expect(await result).toEqual({ weeks });
  });

  it('sends the chosen items of a level as a repeated list, in the order chosen', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(
      client.storeWeeks(PROJECT, {
        customer: 2,
        store: '4740',
        level: 'BRAND',
        items: ['NUTELLA', 'FERRERO ROCHER'],
      }),
    );

    const req = http.expectOne(() => true);
    expect(req.request.params.getAll('items[]')).toEqual(['NUTELLA', 'FERRERO ROCHER']);
    expect(req.request.params.keys()).toEqual([
      'destination',
      'projectType',
      'v',
      'projectID',
      'customer',
      'items[]',
      'level',
      'store',
    ]);
    req.flush(JSON.stringify({ ok: true, data: { weeks: [] } }));
    await result;
  });

  it('requests the items of a level for a store', async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(
      client.levelItems(PROJECT, { customer: 2, store: '4740', level: 'BRAND' }),
    );

    const req = http.expectOne(() => true);
    expect(req.request.urlWithParams).toContain('destination=tabappv2%5CLevelItems');
    expect(req.request.urlWithParams).toContain('&customer=2&level=BRAND&store=4740&weekly=1');
    const items = [{ name: 'NUTELLA', value: 2056.87, units: 646 }];
    req.flush(JSON.stringify({ ok: true, data: { items } }));

    expect(await result).toEqual({ items });
  });

  it("requests the project's stickers and gives them in the order sent", async () => {
    const { client, http } = setUp();
    const result = firstValueFrom(client.stickers(PROJECT));

    const req = http.expectOne(() => true);
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).toBe(
      '/comphp/index.php?destination=tabappv2%5CStickers&projectType=sales-builder&v=v4' +
        '&projectID=MHJzNTM3TVkvblFk%2BOjq3EXO84yUmml/DViFzcQlr==',
    );
    const image = 'data:image/png;base64,UE5H';
    const stickers = [
      { id: 9, name: 'Easter egg', width: 300, height: 300, image },
      { id: 4, name: 'Summer sale', width: 500, height: 250, image },
    ];
    req.flush(JSON.stringify({ ok: true, data: { builtIn: false, stickers } }));

    expect(await result).toEqual({ builtIn: false, stickers });
  });

  it('saves a story by POST with a JSON body, the story ID and revision in the URL', async () => {
    const { client, http } = setUp();
    const story = { customer: 2, store: '4740', headline: 'Up 54%' } as unknown as Parameters<
      TabappV2Client['saveStory']
    >[1];
    const result = firstValueFrom(
      client.saveStory(PROJECT, story, '3f1c2a4e-8b7d-4c21-9e5f-0a1b2c3d4e5f', 2),
    );

    const req = http.expectOne(() => true);
    expect(req.request.method).toBe('POST');
    expect(req.request.urlWithParams).toBe(
      '/comphp/index.php?destination=tabappv2%5CSaveStory&projectType=sales-builder&v=v4' +
        '&projectID=MHJzNTM3TVkvblFk%2BOjq3EXO84yUmml/DViFzcQlr==&revision=2&storyId=3f1c2a4e-8b7d-4c21-9e5f-0a1b2c3d4e5f',
    );
    expect(req.request.headers.get('Content-Type')).toBe('application/json');
    expect(req.request.body).toBe(JSON.stringify(story));
    req.flush(
      JSON.stringify({
        ok: true,
        data: { storyId: '3f1c2a4e-8b7d-4c21-9e5f-0a1b2c3d4e5f', revision: 2 },
      }),
    );

    expect(await result).toEqual({ storyId: '3f1c2a4e-8b7d-4c21-9e5f-0a1b2c3d4e5f', revision: 2 });
  });
});
