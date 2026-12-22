import { SlideFacts } from '../app/features/build-story/slide';

/** The slide facts of a store with 52 weeks shown, the activity in week index 30. */
export const SAMPLE_FACTS: SlideFacts = {
  customer: 'Asda',
  customerMark: { text: 'ASDA', color: '#4F7F13' },
  store: 'GOOSE GREEN ASD',
  storeNumber: '4949',
  scopeTitle: 'NUTELLA',
  periodText: '5 Jun 2026 - 24 Jul 2026',
  upliftText: '54%',
  addedText: '£232',
  addedLabel: 'INCREMENTAL VALUE',
  beforeText: '£56',
  afterText: '£422',
  series: Array.from({ length: 52 }, (_, i) => 100 + i),
  labels: Array.from({ length: 52 }, (_, i) => `week ${i + 1}`),
  split: 30,
};
