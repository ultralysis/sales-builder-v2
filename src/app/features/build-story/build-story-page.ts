import {
  Component,
  computed,
  DOCUMENT,
  effect,
  inject,
  resource,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TabappV2Client } from '../../core/api/tabapp-v2-client';
import { DateRange, StorySave, WeekSales } from '../../core/api/tabapp-v2.types';
import { ProjectContext } from '../../core/project/project-context';
import { StoryFlow } from '../../flow/story-flow';
import { formatWeekEnding } from '../find-uplift/format';
import { periods, WeekRange } from '../find-uplift/uplift';
import { BuildStoryState } from './build-story-state';
import { clampToSlide, StickerEditor } from './sticker-editor';
import { StickerCatalogue } from './sticker-catalogue';
import { DownloadSink } from './download-sink';
import { FeedbackForm } from './feedback-form';
import { LogoLoader } from './logo';
import { preset, PresetId, PRESETS } from './presets';
import {
  buildSlide,
  DEFAULT_ACTION_TITLE,
  Layout,
  PHOTO_ASPECTS,
  slideFileName,
  StoryInputs,
} from './slide';
import { CENTRED, renderPhoto, shownPart } from './photo';
import { PhotoEditor } from './photo-editor';
// import { ProductPhotoEditor } from './product-photo-editor'; // hidden for now, see build-story-page.html
import { canvasMeasure, exportPng, SlideImages } from './slide-canvas';
import { preloadPptx, PptxImages, writePptxBlob } from './slide-pptx';
import { SlidePreview } from './slide-preview';
import { activityKey, slideFacts } from './story-facts';

/** Text limits of Step 3 (confirmed with the user on 2026-12-14). */
export const LIMITS = {
  slideTitle: 60,
  headline: 90,
  actionText: 280,
  extraAnswer: 280,
  caption: 120,
} as const;

/** Step 3: turn the activity week into a one-page success-story slide. */
@Component({
  selector: 'sb-build-story-page',
  imports: [FeedbackForm, PhotoEditor, RouterLink, SlidePreview, StickerEditor],
  templateUrl: './build-story-page.html',
  styleUrl: './build-story-page.scss',
})
export class BuildStoryPage {
  private readonly project = inject(ProjectContext);
  protected readonly flow = inject(StoryFlow);
  protected readonly state = inject(BuildStoryState);
  private readonly document = inject(DOCUMENT);
  private readonly client = inject(TabappV2Client);
  private readonly sink = inject(DownloadSink);
  private readonly stickers = inject(StickerCatalogue);
  private readonly logoLoader = inject(LogoLoader);
  /** The customer's logo image; none while it loads or when the customer has none. */
  private readonly logo = resource({
    params: () => this.flow.store()?.customerLogo ?? undefined,
    loader: ({ params }) => this.logoLoader.load(params),
  });

  protected readonly limits = LIMITS;
  protected readonly layouts: { id: Layout; label: string }[] = [
    { id: 'photo', label: 'Photo-led' },
    { id: 'sales', label: 'Sales-led' },
    { id: 'simple', label: 'Simple win' },
  ];
  protected readonly layoutLabel = computed(
    () => this.layouts.find((l) => l.id === this.inputs().layout)?.label ?? '',
  );
  /** The slide title is edited in place, opened with the pencil. */
  protected readonly editingTitle = signal(false);

  protected readonly inputs = this.state.inputs;
  protected readonly presets = PRESETS;
  protected readonly preset = computed(() => preset(this.state.preset()));

  private readonly measure = canvasMeasure(this.document.createElement('canvas').getContext('2d')!);

  protected readonly facts = computed(() => {
    const store = this.flow.store();
    const activity = this.flow.activity();
    return store && activity
      ? slideFacts(store, activity, this.project.config()?.currencySign ?? '')
      : null;
  });

  protected readonly slide = computed(() => {
    const facts = this.facts();
    if (!facts) return null;
    const inputs = this.inputs();
    const photo = this.state.photo();
    const shown = photo
      ? shownPart(photo, PHOTO_ASPECTS[inputs.photoShape], this.state.framing())
      : undefined;
    return buildSlide(facts, inputs, this.measure, shown);
  });

  /** The framed photo, drawn once for the slide, the editor and the downloads. */
  protected readonly framedPhoto = computed(() => {
    const photo = this.state.photo();
    const frame = this.slide()?.photo;
    if (!photo || !frame) return null;
    return renderPhoto(
      photo,
      frame.w / frame.h,
      this.state.framing(),
      () => this.document.createElement('canvas'),
      this.state.adjustments(),
    );
  });

  protected readonly images = computed<SlideImages>(() => ({
    photo: this.framedPhoto(),
    logo: this.logo.value() ?? null,
    product: this.state.productPhoto(),
    stickers: this.stickers.images(),
  }));

  /** The sticker controls are left out when the project offers none and none is on the slide. */
  protected readonly showsStickers = computed(
    () =>
      this.stickers.loading() ||
      this.stickers.offered().length > 0 ||
      this.inputs().stickers.length > 0,
  );

  protected readonly activityNote = computed(() => {
    const activity = this.flow.activity();
    return activity ? `Activity week ending ${formatWeekEnding(activity.week.endDate)}` : '';
  });

  protected readonly tabs = [
    { id: 'slide', label: 'Build slide' },
    { id: 'feedback', label: 'Optional feedback' },
  ] as const;
  protected readonly tab = signal<'slide' | 'feedback'>('slide');

  protected readonly downloadError = signal('');
  protected readonly writingPptx = signal(false);

  constructor() {
    // Load the PowerPoint writer now, so it is ready when "Download PowerPoint" is tapped.
    preloadPptx().catch(() => undefined);
    effect(() => {
      const store = this.flow.store();
      const activity = this.flow.activity();
      if (store && activity) untracked(() => this.state.openFor(activityKey(store, activity)));
    });
  }

  protected chooseLayout(layout: Layout): void {
    this.state.update({ layout });
  }

  protected onText(field: 'slideTitle' | 'actionText' | 'headline', event: Event): void {
    this.state.update({
      [field]: (event.target as HTMLInputElement | HTMLTextAreaElement).value,
    } as Partial<StoryInputs>);
  }

  protected moveSticker(move: { id: string; x: number; y: number }): void {
    this.state.update({
      stickers: this.inputs().stickers.map((s) =>
        s.id === move.id ? clampToSlide({ ...s, x: move.x, y: move.y }) : s,
      ),
    });
  }

  /** The tabs pattern: Left and Right (and Home, End) move between the tabs and focus them. */
  protected onTabKeydown(event: KeyboardEvent): void {
    const order = this.tabs.map((t) => t.id);
    const at = order.indexOf(this.tab());
    const next: Record<string, number> = {
      ArrowRight: (at + 1) % order.length,
      ArrowLeft: (at - 1 + order.length) % order.length,
      Home: 0,
      End: order.length - 1,
    };
    const index = next[event.key];
    if (index === undefined) return;
    event.preventDefault();
    this.tab.set(order[index]);
    this.document.getElementById(`tab-${order[index]}`)?.focus();
  }

  protected choosePreset(event: Event): void {
    this.state.preset.set((event.target as HTMLSelectElement).value as PresetId);
    this.state.photoError.set('');
  }

  protected onExtraAnswer(event: Event): void {
    this.state.extraAnswer.set((event.target as HTMLTextAreaElement).value);
  }

  /** Shelf Reset's after photo for the second PowerPoint slide, framed like the slide photo. */
  private afterPhotoData(): string | null {
    const after = this.state.afterPhoto();
    if (!after || !this.preset().afterPhoto) return null;
    return renderPhoto(after, 1190 / 700, CENTRED, () =>
      this.document.createElement('canvas'),
    ).toDataURL('image/jpeg', 0.9);
  }

  protected toggleShowCustomer(event: Event): void {
    this.state.update({ showCustomer: (event.target as HTMLInputElement).checked });
  }

  protected resetTitle(): void {
    this.state.update({ slideTitle: DEFAULT_ACTION_TITLE });
  }

  protected left(field: keyof typeof LIMITS, value: string): string {
    const left = LIMITS[field] - value.length;
    return `${left} ${left === 1 ? 'character' : 'characters'} left`;
  }

  /** Draws and downloads the PNG inside the tap (tablets drop later downloads), then saves the story. */
  protected downloadPng(): void {
    const slide = this.slide();
    if (!slide || !this.readyToDownload()) return;
    try {
      exportPng(
        slide,
        this.images(),
        () => this.document.createElement('canvas'),
        this.fileName('png'),
        (url, name) => this.sink.downloadUrl(url, name),
      );
    } catch {
      this.downloadError.set('The slide could not be drawn on this browser.');
      return;
    }
    this.afterDownload('png');
  }

  /** Writes the PowerPoint (pptxgenjs is preloaded), downloads it, and offers a link in case it was blocked. */
  protected async downloadPptx(): Promise<void> {
    const slide = this.slide();
    if (!slide || !this.readyToDownload() || this.writingPptx()) return;
    this.writingPptx.set(true);
    try {
      const framed = this.framedPhoto();
      const images: PptxImages = {
        photo: framed ? framed.toDataURL('image/jpeg', 0.9) : null,
        afterPhoto: this.afterPhotoData(),
        logo: this.logo.value() ?? null,
        product: this.state.productPhoto(),
        stickers: this.stickers.pictures(),
      };
      const blob = await writePptxBlob(
        slide,
        images,
        images.afterPhoto ? 'After shelf reset' : null,
      );
      const fileName = this.fileName('pptx');
      this.sink.downloadBlob(blob, fileName);
      const old = this.state.pptxReady();
      if (old?.url) URL.revokeObjectURL(old.url);
      this.state.pptxReady.set({
        url: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : '',
        fileName,
      });
      this.afterDownload('pptx');
    } catch {
      this.downloadError.set('The PowerPoint could not be written. Please try again.');
    } finally {
      this.writingPptx.set(false);
    }
  }

  protected retrySave(): void {
    const last = this.state.lastSave();
    if (last) void this.send(last.story, last.revision);
  }

  /** Whether the story can be downloaded; says what is missing and moves focus to it when not. */
  private readyToDownload(): boolean {
    this.downloadError.set('');
    if (this.preset().beforePhotoRequired && !this.state.photo()) {
      this.state.photoError.set(`Add the ${this.preset().photoLabel.toLowerCase()} to continue.`);
      this.document.getElementById('photo-file')?.focus();
      return false;
    }
    return true;
  }

  private afterDownload(kind: 'png' | 'pptx'): void {
    this.flow.markStoryDownloaded();
    this.state.downloads.update((downloads) =>
      downloads.includes(kind) ? downloads : [...downloads, kind].sort(),
    );
    const story = this.storyToSave();
    if (!story) return;
    const revision = this.state.revision() + 1;
    this.state.revision.set(revision);
    void this.send(story, revision);
  }

  private async send(story: StorySave, revision: number): Promise<void> {
    this.state.lastSave.set({ story, revision });
    this.state.saveStatus.set('saving');
    try {
      await firstValueFrom(
        this.client.saveStory(
          this.project.projectId() ?? '',
          story,
          this.state.storyId(),
          revision,
        ),
      );
      this.state.saveStatus.set('saved');
    } catch {
      this.state.saveStatus.set('failed');
    }
  }

  private storyToSave(): StorySave | null {
    const store = this.flow.store();
    const activity = this.flow.activity();
    if (!store || !activity) return null;
    const inputs = this.inputs();
    const { beforeAverage, afterAverage, upliftPercent, addedValue } = activity.figures;
    const { before, after } = periods(activity.series.length, activity.weekIndex, activity.window);
    return {
      customer: store.gid,
      store: store.sno,
      storeName: store.name,
      customerName: store.customer,
      week: { year: activity.week.year, week: activity.week.week, endDate: activity.week.endDate },
      metric: activity.metric,
      level: activity.level,
      items: activity.items,
      window: activity.window,
      chartRange: datesOf(activity.series, activity.shown),
      averagesRange: datesOf(activity.series, { start: before.start, end: after.end }),
      figures: { beforeAverage, afterAverage, upliftPercent, addedValue },
      preset: this.state.preset(),
      layout: inputs.layout,
      slideTitle: inputs.slideTitle.trim() || DEFAULT_ACTION_TITLE,
      actionText: inputs.actionText.trim(),
      headline: inputs.headline.trim(),
      extraAnswer: this.state.extraAnswer().trim(),
      caption: inputs.caption.trim(),
      stickerCount: inputs.stickers.length,
      downloads: this.state.downloads(),
      feedback: this.state.feedback(),
    };
  }

  private fileName(extension: string): string {
    const store = this.flow.store();
    const activity = this.flow.activity();
    return slideFileName(
      store?.customer ?? '',
      store?.name ?? '',
      activity?.week.endDate ?? '',
      extension,
    );
  }
}

/** The week-ending dates of the first and last week of a range. */
function datesOf(series: readonly WeekSales[], { start, end }: WeekRange): DateRange {
  return { from: series[start].endDate, to: series[end - 1].endDate };
}
