import { Service, signal } from '@angular/core';
import { StorySave } from '../../core/api/tabapp-v2.types';
import { Adjustments, CENTRED, Framing, LoadedPhoto, NEUTRAL } from './photo';
import { LogoImage } from './logo';
import { PresetId } from './presets';
import { defaultInputs, StoryInputs } from './slide';
import { newUuid } from '../../shared/ids/uuid';

export interface Feedback {
  activationSource: string;
  challenges: string;
  ratings: { recommend: number; ease: number; uplift: number };
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed';

/**
 * What the user has built on Step 3, kept while the app is open so that "Change week" and coming
 * back keeps the story. A new activity (another store, week or scope) starts a new story.
 */
@Service()
export class BuildStoryState {
  /** Identifies the activity this story belongs to; null until Step 3 first opens. */
  readonly activityKey = signal<string | null>(null);
  /** A new UUID per story; the save key. */
  readonly storyId = signal('');
  /** Increases with every save. */
  readonly revision = signal(0);
  readonly inputs = signal<StoryInputs>(defaultInputs());
  readonly preset = signal<PresetId>('none');
  readonly extraAnswer = signal('');
  readonly feedback = signal<Feedback>(emptyFeedback());
  readonly downloads = signal<readonly ('png' | 'pptx')[]>([]);
  readonly saveStatus = signal<SaveStatus>('idle');
  readonly photo = signal<LoadedPhoto | null>(null);
  readonly framing = signal<Framing>(CENTRED);
  /** "Done with photo": the framing cannot change until "Edit photo". */
  readonly photoLocked = signal(false);
  readonly adjustments = signal<Adjustments>(NEUTRAL);
  /** Shelf Reset's after photo: a second PowerPoint slide, not on this slide. */
  readonly afterPhoto = signal<LoadedPhoto | null>(null);
  /** The optional product photo at the bottom right of the slide. */
  readonly productPhoto = signal<(LogoImage & { name: string }) | null>(null);
  readonly photoError = signal('');
  /** The last save sent, repeated as is by "Try again". */
  readonly lastSave = signal<{ story: StorySave; revision: number } | null>(null);
  /** The last PowerPoint written, offered as a link in case the browser blocked its download. */
  readonly pptxReady = signal<{ url: string; fileName: string } | null>(null);

  /** Starts a new story for an activity, unless the story already belongs to it. */
  openFor(activityKey: string): void {
    if (this.activityKey() === activityKey) return;
    this.activityKey.set(activityKey);
    this.storyId.set(newUuid());
    this.revision.set(0);
    this.inputs.set(defaultInputs());
    this.preset.set('none');
    this.extraAnswer.set('');
    this.feedback.set(emptyFeedback());
    this.downloads.set([]);
    this.saveStatus.set('idle');
    this.photo.set(null);
    this.framing.set(CENTRED);
    this.photoLocked.set(false);
    this.adjustments.set(NEUTRAL);
    this.afterPhoto.set(null);
    this.productPhoto.set(null);
    this.photoError.set('');
    this.lastSave.set(null);
    this.pptxReady.set(null);
  }

  update(change: Partial<StoryInputs>): void {
    this.inputs.update((inputs) => ({ ...inputs, ...change }));
  }
}

function emptyFeedback(): Feedback {
  return { activationSource: '', challenges: '', ratings: { recommend: 0, ease: 0, uplift: 0 } };
}
