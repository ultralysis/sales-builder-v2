import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { apiErrorOf } from '../../core/api/api-error';
import { TabappV2Client } from '../../core/api/tabapp-v2-client';
import { ProjectSticker } from '../../core/api/tabapp-v2.types';
import { ProjectContext } from '../../core/project/project-context';
import { BUILT_IN_STICKERS, Sticker } from './stickers';

/**
 * The stickers Step 3 offers: the built-in ones, unless the project switched them off, then the project's.
 * Only Step 3 injects it, so the request starts when Step 3 first opens. An answer is kept for the whole
 * visit, so a sticker on the slide never loses its picture.
 */
@Service()
export class StickerCatalogue {
  private readonly client = inject(TabappV2Client);
  private readonly project = inject(ProjectContext);

  private readonly answer = rxResource({
    params: () => this.project.projectId() ?? undefined,
    stream: ({ params }) => this.client.stickers(params),
  });

  readonly loading = this.answer.isLoading;
  readonly failed = computed(() => this.answer.error() !== undefined && !this.loading());

  private readonly uploads = computed<readonly Sticker[]>(() =>
    this.answer.hasValue() ? this.answer.value().stickers.map(toSticker) : [],
  );

  readonly offered = computed<readonly Sticker[]>(() => {
    if (this.answer.hasValue())
      return this.answer.value().builtIn
        ? [...BUILT_IN_STICKERS, ...this.uploads()]
        : this.uploads();
    // The error stays while "Try again" runs, and so do the built-in stickers.
    return this.answer.error() === undefined ? [] : BUILT_IN_STICKERS;
  });

  /** Every picture as a data URL, by key; also of built-in stickers switched off after one was placed. */
  readonly pictures = computed<ReadonlyMap<string, string>>(
    () => new Map([...BUILT_IN_STICKERS, ...this.uploads()].map((s) => [s.key, s.image])),
  );

  private readonly loadedImages = signal<ReadonlyMap<string, HTMLImageElement>>(new Map());
  /** The pictures the canvas can draw by now, by key. */
  readonly images = this.loadedImages.asReadonly();
  private readonly requested = new Set<string>();

  constructor() {
    effect(() => {
      for (const [key, picture] of this.pictures()) this.loadImage(key, picture);
    });
    effect(() => {
      const failure = this.answer.error();
      if (failure && apiErrorOf(failure).kind === 'unauthenticated')
        untracked(() => this.project.reportSessionEnded());
    });
  }

  retry(): void {
    if (this.failed()) this.answer.reload();
  }

  private loadImage(key: string, picture: string): void {
    if (this.requested.has(key)) return;
    this.requested.add(key);
    const image = new Image();
    image.onload = () => this.loadedImages.update((images) => new Map(images).set(key, image));
    image.src = picture;
  }
}

function toSticker({ id, name, width, height, image }: ProjectSticker): Sticker {
  return { key: `project-${id}`, name, aspect: width / height, image };
}
