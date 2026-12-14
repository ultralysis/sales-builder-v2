import { of, throwError } from 'rxjs';
import { ApiError, ApiFailure } from '../../core/api/api-error';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { openApp, resetLocation } from '../../../testing/open-app';
import { TERRITORY_CONFIG } from '../../../testing/sample-data';

function clientFailingWith(error: ApiError) {
  const client = new FakeTabappV2Client();
  client.onProjectConfig = () => throwError(() => new ApiFailure(error));
  return client;
}

function text(root: HTMLElement) {
  return root.textContent?.replace(/\s+/g, ' ') ?? '';
}

describe('app messages', () => {
  afterEach(resetLocation);

  it('reports an incomplete link without a projectID and makes no request', async () => {
    const client = new FakeTabappV2Client();
    const { root } = await openApp('/store', { search: '', client });

    expect(root.querySelector('h1')?.textContent).toContain('This link is incomplete');
    expect(text(root)).toContain('Open Sales Builder from your portal');
    expect(client.configCalls).toEqual([]);
    expect(root.querySelector('nav[aria-label="Progress"]')).toBeNull();
  });

  it('reports an unavailable project with no step content', async () => {
    const { root } = await openApp('/store', {
      client: clientFailingWith({ kind: 'projectNotFound', message: 'No such project' }),
    });

    expect(root.querySelector('h1')?.textContent).toContain('This project is unavailable');
    expect(text(root)).not.toContain('Choose your store');
  });

  it('asks the user to sign in again when the session has ended', async () => {
    const { root } = await openApp('/store', { client: clientFailingWith({ kind: 'unauthenticated' }) });

    expect(root.querySelector('h1')?.textContent).toContain('Your session has ended');
    expect(text(root)).toContain('sign in again from your portal');
    expect(text(root)).not.toContain('Choose your store');
    expect(root.querySelector('button')).toBeNull();
  });

  it('reports a project that is not set up for Sales Builder', async () => {
    const { root } = await openApp('/store', {
      client: clientFailingWith({ kind: 'configInvalid', message: 'x', setting: 'level_to_chart_settings' }),
    });

    expect(root.querySelector('h1')?.textContent).toContain('This project is not set up for Sales Builder');
  });

  it('shows the reason the server gives, such as maintenance', async () => {
    const { root } = await openApp('/store', {
      client: clientFailingWith({ kind: 'server', message: 'This project is being updated. Please try again later.' }),
    });

    expect(text(root)).toContain('This project is being updated. Please try again later.');
  });

  it('offers Try again after a server error, and shows Step 1 when the retry succeeds', async () => {
    const client = clientFailingWith({ kind: 'server' });
    const { root, settle } = await openApp('/store', { client });
    expect(root.querySelector('h1')?.textContent).toContain('Sales Builder could not load this project');
    expect(describeViolations(await axeViolations(root))).toEqual([]);

    client.onProjectConfig = () => of(TERRITORY_CONFIG);
    const retry = [...root.querySelectorAll('button')].find((b) => b.textContent?.includes('Try again'));
    retry?.click();
    await settle();

    expect(client.configCalls.length).toBe(2);
    expect(root.querySelector('h1')?.textContent).toContain('Choose your store');
  });
});
