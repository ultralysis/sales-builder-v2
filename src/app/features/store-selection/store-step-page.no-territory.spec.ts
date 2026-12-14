import { of } from 'rxjs';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { byLabel, openApp, resetLocation, textOf } from '../../../testing/open-app';
import { NO_TERRITORY_CONFIG } from '../../../testing/sample-data';

describe('Step 1 for a project without territory', () => {
  afterEach(resetLocation);

  it('hides the territory field and lists the project stores straight away', async () => {
    const client = new FakeTabappV2Client();
    client.onProjectConfig = () => of(NO_TERRITORY_CONFIG);
    const { root } = await openApp('/store', { client });

    expect(byLabel(root, 'Territory code')).toBeNull();
    expect(byLabel(root, 'Remember this territory on this tablet')).toBeNull();
    expect(client.territoryCalls).toEqual([]);
    expect(client.storeCalls).toEqual([{ projectId: 'P497', query: {} }]);
    expect(root.querySelectorAll('[data-testid="store-card"]').length).toBe(6);
    expect(textOf(root.querySelector('header'))).toContain('Gaylea');
  });
});
