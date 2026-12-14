/** The prototype's preset templates: each changes the photo and question texts of Step 3. */

export type PresetId = 'none' | 'display-unit' | 'shelf-tidy' | 'golden-bay' | 'shelf-reset';

export interface Preset {
  id: PresetId;
  name: string;
  /** Shown in the preset choice, for example "Set up a display". */
  summary: string;
  /** Shown under the choice once chosen. */
  description: string;
  photoLabel: string;
  photoHelp: string;
  actionQuestion: string;
  actionExample: string;
  /** An extra question saved with the story; empty for none. */
  extraQuestion: string;
  captionExample: string;
  beforePhotoRequired: boolean;
  /** Shelf Reset's optional after photo, a second PowerPoint slide. */
  afterPhoto: boolean;
}

const STANDARD = {
  photoHelp: 'Optional. Choose a photo from your tablet.',
  captionExample: 'For example: 40 cases ordered | Side stack + wire basket',
  beforePhotoRequired: false,
  afterPhoto: false,
};

export const PRESETS: readonly Preset[] = [
  {
    ...STANDARD,
    id: 'none',
    name: 'No preset',
    summary: 'Standard story',
    description: 'This uses the standard story fields.',
    photoLabel: 'Store photo',
    actionQuestion: 'What did you do?',
    actionExample: 'For example: built a side stack and filled it with stock.',
    extraQuestion: '',
  },
  {
    ...STANDARD,
    id: 'display-unit',
    name: 'Display Unit',
    summary: 'Set up a display',
    description: 'Display Unit preset: capture the unit and describe what you did.',
    photoLabel: 'Display unit photo',
    photoHelp: 'Optional. Add a photo of the display or unit.',
    actionQuestion: 'How did you set up the display unit?',
    actionExample: 'For example: placed it near the entrance and filled it with stock.',
    extraQuestion: 'Which products did the display feature?',
  },
  {
    ...STANDARD,
    id: 'shelf-tidy',
    name: 'Shelf Tidy',
    summary: 'Improve the shelf',
    description: 'Shelf Tidy preset: capture the shelf and describe the change.',
    photoLabel: 'Shelf photo',
    photoHelp: 'Optional. Add a photo of the shelf improvement.',
    actionQuestion: 'What did you improve on the shelf?',
    actionExample: 'For example: blocked the products together and filled gaps.',
    extraQuestion: 'What was the main shelf improvement?',
    captionExample: 'For example: Shelf reset | Products grouped and gaps filled',
  },
  {
    ...STANDARD,
    id: 'golden-bay',
    name: 'Golden Bay',
    summary: 'Campaign activation',
    description: 'Golden Bay preset: capture the activation and describe what happened.',
    photoLabel: 'Golden Bay activation photo',
    photoHelp: 'Optional. Add a photo of the campaign activation.',
    actionQuestion: 'What happened during the Golden Bay activation?',
    actionExample: 'Describe what you set up or changed in store.',
    extraQuestion: 'What helped you secure the activation?',
    captionExample: 'For example: Golden Bay display | Extra facings added',
  },
  {
    ...STANDARD,
    id: 'shelf-reset',
    name: 'Shelf Reset',
    summary: 'Before and after',
    description: 'Shelf Reset preset: add a before photo and, if available, an after photo.',
    photoLabel: 'Before shelf reset photo',
    photoHelp: 'Required for Shelf Reset. Add the before photo; it will appear on the slide.',
    actionQuestion: 'What did you change during the shelf reset?',
    actionExample: 'For example: cleared the shelf, reorganised the products and filled gaps.',
    extraQuestion: 'What looked different after the reset?',
    captionExample: 'For example: After reset | Full shelf with products grouped',
    beforePhotoRequired: true,
    afterPhoto: true,
  },
];

export function preset(id: PresetId): Preset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}
