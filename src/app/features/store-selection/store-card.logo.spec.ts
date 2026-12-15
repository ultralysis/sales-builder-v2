import { of } from 'rxjs';
import { Store } from '../../core/api/tabapp-v2.types';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { openStep1WithTerritory, resetLocation, textOf } from '../../../testing/open-app';
import { CUSTOMERS } from '../../../testing/sample-data';

const COOP_LOGO = '/assets/img/apk-group-logo/7.png?v=1787663274';

const STORES: Store[] = [
  {
    gid: 7,
    customer: 'COOP Hive',
    customerColor: null,
    customerLogo: COOP_LOGO,
    sno: '5000128082183',
    name: '5000128082183 COOP',
  },
  {
    gid: 4,
    customer: 'Waitrose',
    customerColor: '#5C8018',
    customerLogo: null,
    sno: '711',
    name: 'Aberdeen Waitrose',
  },
];

async function openWithLogos() {
  const client = new FakeTabappV2Client();
  client.onStores = () => of({ stores: STORES, customers: CUSTOMERS, truncated: false });
  return openStep1WithTerritory('RDM23010', { client });
}

function card(root: HTMLElement, customer: string): HTMLElement {
  const found = [...root.querySelectorAll<HTMLElement>('[data-testid="store-card"]')].find((c) =>
    textOf(c).includes(customer),
  );
  if (!found) throw new Error(`No card for ${customer}`);
  return found;
}

describe('Step 1 store card logos', () => {
  afterEach(resetLocation);

  it("shows the customer's logo image, as decoration, when the customer has one", async () => {
    const { root } = await openWithLogos();

    const logo = card(root, 'COOP Hive').querySelector<HTMLImageElement>(
      '[data-testid="customer-logo"]',
    );
    expect(logo?.getAttribute('src')).toBe(COOP_LOGO);
    expect(logo?.getAttribute('alt')).toBe('');
    expect(card(root, 'COOP Hive').querySelector('[data-testid="customer-badge"]')).toBeNull();
    expect(textOf(card(root, 'COOP Hive').querySelector('[data-testid="store-customer"]'))).toBe(
      'COOP Hive',
    );
  });

  it('shows the customer name badge when the customer has no logo', async () => {
    const { root } = await openWithLogos();

    expect(card(root, 'Waitrose').querySelector('[data-testid="customer-logo"]')).toBeNull();
    expect(textOf(card(root, 'Waitrose').querySelector('[data-testid="customer-badge"]'))).toBe(
      'Waitrose',
    );
  });

  it('shows the customer name badge when the logo image fails to load', async () => {
    const { root, settle } = await openWithLogos();

    card(root, 'COOP Hive')
      .querySelector('[data-testid="customer-logo"]')
      ?.dispatchEvent(new Event('error'));
    await settle();

    expect(card(root, 'COOP Hive').querySelector('[data-testid="customer-logo"]')).toBeNull();
    expect(textOf(card(root, 'COOP Hive').querySelector('[data-testid="customer-badge"]'))).toBe(
      'COOP Hive',
    );
  });

  it('passes the axe checks with logos and badges', async () => {
    const { root } = await openWithLogos();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});
