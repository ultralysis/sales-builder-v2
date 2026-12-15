import { throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  openApp,
  openStep1WithTerritory,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';

describe('Step 1 errors', () => {
  afterEach(resetLocation);

  it('shows a store list failure in the store area with Try again, keeping the territory field usable', async () => {
    const client = new FakeTabappV2Client();
    const working = client.onStores;
    client.onStores = () => throwError(() => new ApiFailure({ kind: 'server' }));
    const { root, settle } = await openStep1WithTerritory('RDM23010', { client });

    const area = root.querySelector('[data-testid="store-area"]');
    expect(textOf(area)).toContain('could not load the stores');
    expect(byLabel<HTMLInputElement>(root, 'Territory code')?.disabled).toBe(false);

    client.onStores = working;
    buttonNamed(area as HTMLElement, 'Try again')?.click();
    await settle();

    expect(textOf(root.querySelector('[data-testid="store-area"]'))).not.toContain(
      'could not load the stores',
    );
    expect(root.querySelectorAll('[data-testid="store-card"]').length).toBe(6);
  });

  it('shows a territory list failure with Try again', async () => {
    const client = new FakeTabappV2Client();
    const working = client.onTerritories;
    client.onTerritories = () => throwError(() => new ApiFailure({ kind: 'network' }));
    const { root, settle } = await openApp('/store', { client });

    expect(textOf(root)).toContain('could not load the territories');

    client.onTerritories = working;
    buttonNamed(root, 'Try again')?.click();
    await settle();

    expect(textOf(root)).not.toContain('could not load the territories');
    typeInto(byLabel(root, 'Territory code'), 'RDM23010');
    await settle();
    expect(root.querySelectorAll('[data-testid="store-card"]').length).toBe(6);
  });

  it('replaces Step 1 with the sign-in message when the store request is rejected as unauthenticated', async () => {
    const client = new FakeTabappV2Client();
    client.onStores = () => throwError(() => new ApiFailure({ kind: 'unauthenticated' }));
    const { root } = await openStep1WithTerritory('RDM23010', { client });

    expect(textOf(root.querySelector('h1'))).toContain('Your session has ended');
    expect(textOf(root)).not.toContain('Choose your store');
    expect(client.storeCalls.length).toBe(1);
  });
});
