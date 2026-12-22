import { sampleActivity } from '../../../testing/sample-activity';
import { RDM_STORES } from '../../../testing/sample-data';
import { slideFacts } from './story-facts';

describe('slideFacts', () => {
  it('keeps only the weeks the Step 2 chart showed, with the activity week marked', () => {
    const activity = sampleActivity({ window: 3, shown: { start: 27, end: 33 } });

    const facts = slideFacts(RDM_STORES[0], activity, '£');

    expect(facts.series).toEqual(activity.series.slice(27, 33).map((w) => w.value));
    expect(facts.labels).toHaveLength(6);
    expect(facts.labels[3]).toBe('3 Jul');
    expect(facts.split).toBe(3);
  });

  it('gives the averages and the added label in the metric of Step 2', () => {
    const value = slideFacts(RDM_STORES[0], sampleActivity(), '£');
    expect(value.beforeText).toMatch(/^£/);
    expect(value.addedLabel).toBe('INCREMENTAL VALUE');
    const units = slideFacts(RDM_STORES[0], sampleActivity({ metric: 'units' }), '£');
    expect(units.beforeText).toMatch(/ units?$/);
    expect(units.addedText).toMatch(/ units?$/);
    expect(units.addedLabel).toBe('INCREMENTAL UNITS');
  });

  it("writes names, dates and the uplift as the client's slide does", () => {
    const store = { ...RDM_STORES[0], name: 'STOKE-ON-TRENT EXTRA' };
    const facts = slideFacts(
      store,
      sampleActivity({ title: "NUTELLA B-READY T6 750ML KP'S" }),
      '£',
    );

    expect(facts.store).toBe('Stoke-On-Trent Extra');
    expect(facts.scopeTitle).toBe("Nutella B-Ready T6 750ML KP's");
    expect(facts.upliftText).toBe('54%');
    expect(facts.periodText).toBe('5 Jun 2026 - 24 Jul 2026');
    expect(slideFacts(store, sampleActivity({ title: 'All store sales' }), '£').scopeTitle).toBe(
      'All store sales',
    );
  });
});
