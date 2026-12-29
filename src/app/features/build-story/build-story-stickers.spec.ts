import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { ProjectSticker, StickersResult } from '../../core/api/tabapp-v2.types';
import { StoryFlow } from '../../flow/story-flow';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  openApp,
  press,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { RecordingContext } from '../../../testing/recording-canvas';
import { sampleActivity } from '../../../testing/sample-activity';
import { PROJECT_STICKERS, RDM_STORES } from '../../../testing/sample-data';

function stickerRows(root: HTMLElement): string[] {
  return [...root.querySelectorAll('[data-testid="sticker-name"]')].map((n) => textOf(n));
}

/** The names on the "Add ..." picture buttons, in order. */
function offered(root: HTMLElement): string[] {
  return [...root.querySelectorAll('sb-sticker-picker button')]
    .map((b) => textOf(b))
    .filter((name) => name.startsWith('Add '))
    .map((name) => name.slice('Add '.length));
}

function stickerStatus(root: HTMLElement): string {
  return textOf(root.querySelector('sb-sticker-picker [role="status"]'));
}

function clientWith(
  stickers: ProjectSticker[] = PROJECT_STICKERS,
  builtIn = true,
): FakeTabappV2Client {
  const client = new FakeTabappV2Client();
  client.onStickers = () => of({ builtIn, stickers });
  return client;
}

describe('Step 3 stickers', () => {
  afterEach(resetLocation);

  it('offers the stickers as picture buttons with the help to drag them', async () => {
    const { root } = await openStep3();

    const smiley = buttonNamed(root, 'Add Smiley');
    expect(smiley?.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(smiley?.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    expect(buttonNamed(root, 'Add Christmas tree')?.querySelector('img')).not.toBeNull();
    expect(textOf(root.querySelector('[data-testid="sticker-help"]'))).toBe(
      'Add one, then drag it anywhere on the slide.',
    );
  });

  it('adds a smiley and a Christmas tree to the slide and lists them', async () => {
    const { root, settle } = await openStep3();

    buttonNamed(root, 'Add Smiley')?.click();
    buttonNamed(root, 'Add Christmas tree')?.click();
    await settle();

    expect(stickerRows(root)).toEqual(['Smiley 1', 'Christmas tree 2']);
    expect(slideText(root)).toContain('Stickers: Smiley, Christmas tree');
  });

  it('moves a sticker with the arrow keys and resizes it', async () => {
    const { root, settle } = await openStep3();
    buttonNamed(root, 'Add Smiley')?.click();
    await settle();
    const position = () => textOf(root.querySelector('[data-testid="sticker-position"]'));
    const before = position();

    const handle = root.querySelector<HTMLElement>('[data-testid="sticker-move"]');
    expect(handle?.getAttribute('aria-label')).toBe('Move Smiley 1 with the arrow keys');
    press(handle, 'ArrowRight');
    press(handle, 'ArrowDown');
    await settle();
    expect(position()).not.toBe(before);
    expect(position()).toMatch(/^\d+% across, \d+% down$/);

    const size = byLabel<HTMLInputElement>(root, 'Size of Smiley 1');
    if (size) size.value = '160';
    size?.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(byLabel<HTMLInputElement>(root, 'Size of Smiley 1')?.value).toBe('160');
  });

  it('removes a sticker', async () => {
    const { root, settle } = await openStep3();
    buttonNamed(root, 'Add Smiley')?.click();
    await settle();

    buttonNamed(root, 'Remove Smiley 1')?.click();
    await settle();

    expect(stickerRows(root)).toEqual([]);
    expect(slideText(root)).not.toContain('Stickers');
  });

  it('allows at most 6 stickers', async () => {
    const { root, settle } = await openStep3();
    for (let i = 0; i < 6; i++) {
      buttonNamed(root, 'Add Smiley')?.click();
      await settle();
    }

    expect(stickerRows(root)).toHaveLength(6);
    expect(buttonNamed(root, 'Add Smiley')?.disabled).toBe(true);
    expect(buttonNamed(root, 'Add Christmas tree')?.disabled).toBe(true);
    expect(textOf(root.querySelector('[data-testid="sticker-limit"]'))).toBe(
      'A slide can have up to 6 stickers.',
    );
  });

  it("offers the project's stickers by their pictures after the built-in ones", async () => {
    const { root } = await openStep3(clientWith());

    expect(offered(root)).toEqual(['Smiley', 'Christmas tree', 'Easter egg', 'Summer sale']);
    const picture = buttonNamed(root, 'Add Summer sale')?.querySelector('img');
    expect(picture?.getAttribute('src')).toBe(PROJECT_STICKERS[1].image);
    expect(picture?.getAttribute('alt')).toBe('');
    expect(stickerStatus(root)).toBe('');
  });

  it("adds, moves, resizes and removes a project's sticker as the built-in ones", async () => {
    const { root, settle } = await openStep3(clientWith());

    buttonNamed(root, 'Add Summer sale')?.click();
    await settle();
    expect(stickerRows(root)).toEqual(['Summer sale 1']);
    expect(slideText(root)).toContain('Stickers: Summer sale');

    const position = () => textOf(root.querySelector('[data-testid="sticker-position"]'));
    const before = position();
    const handle = root.querySelector('[data-testid="sticker-move"]');
    expect(handle?.getAttribute('aria-label')).toBe('Move Summer sale 1 with the arrow keys');
    press(handle, 'ArrowDown');
    await settle();
    expect(position()).not.toBe(before);

    const size = byLabel<HTMLInputElement>(root, 'Size of Summer sale 1');
    if (size) size.value = '200';
    size?.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(byLabel<HTMLInputElement>(root, 'Size of Summer sale 1')?.value).toBe('200');

    buttonNamed(root, 'Remove Summer sale 1')?.click();
    await settle();
    expect(stickerRows(root)).toEqual([]);
  });

  it("counts the project's stickers towards the limit of 6", async () => {
    const { root, settle } = await openStep3(clientWith());
    for (const name of ['Smiley', 'Summer sale', 'Easter egg', 'Smiley', 'Summer sale', 'Smiley']) {
      buttonNamed(root, `Add ${name}`)?.click();
      await settle();
    }

    expect(stickerRows(root)).toHaveLength(6);
    expect(buttonNamed(root, 'Add Summer sale')?.disabled).toBe(true);
    expect(buttonNamed(root, 'Add Smiley')?.disabled).toBe(true);
  });

  it("offers only the project's stickers when the built-in ones are switched off", async () => {
    const { root } = await openStep3(clientWith(PROJECT_STICKERS, false));

    expect(offered(root)).toEqual(['Easter egg', 'Summer sale']);
  });

  it('leaves the sticker controls out when the project offers no sticker', async () => {
    const withStickers = await openStep3(clientWith());
    const blocks = withStickers.root.querySelectorAll('.block').length;
    TestBed.resetTestingModule();
    const { root } = await openStep3(clientWith([], false));

    expect(root.querySelector('sb-sticker-editor')).toBeNull();
    expect(root.querySelectorAll('.block')).toHaveLength(blocks - 1);
    expect(textOf(root)).not.toContain('Stickers');
  });

  it('asks for the stickers when Step 3 opens, once, and not in Steps 1 and 2', async () => {
    const { client, harness, settle } = await openApp('/store');
    const flow = TestBed.inject(StoryFlow);
    flow.chooseStore(RDM_STORES[0]);
    flow.useActivity(sampleActivity());
    await harness.navigateByUrl('/uplift');
    await settle();
    expect(client.stickerCalls).toEqual([]);

    for (const path of ['/story', '/uplift', '/story']) {
      await harness.navigateByUrl(path);
      await settle();
    }
    expect(client.stickerCalls).toEqual(['P497']);
  });

  it('says that the stickers are loading and keeps the rest of the step usable', async () => {
    const answer = new Subject<StickersResult>();
    const client = new FakeTabappV2Client();
    client.onStickers = () => answer;
    const { root, harness, settle } = await openApp('/store', { client });
    const flow = TestBed.inject(StoryFlow);
    flow.chooseStore(RDM_STORES[0]);
    flow.useActivity(sampleActivity());
    await harness.navigateByUrl('/story');
    harness.detectChanges();

    expect(stickerStatus(root)).toBe('Loading the stickers...');
    expect(offered(root)).toEqual([]);
    typeInto(byLabel(root, 'Headline'), 'Written while loading');
    harness.detectChanges();
    expect(slideText(root)).toContain('Written while loading');

    answer.next({ builtIn: true, stickers: PROJECT_STICKERS });
    answer.complete();
    await settle();
    expect(stickerStatus(root)).toBe('');
    expect(offered(root)).toEqual(['Smiley', 'Christmas tree', 'Easter egg', 'Summer sale']);
  });

  it('offers the built-in stickers when the request fails, and the others after "Try again"', async () => {
    const client = new FakeTabappV2Client();
    client.onStickers = () => throwError(() => new ApiFailure({ kind: 'server' }));
    const { root, harness, settle } = await openStep3(client);

    expect(offered(root)).toEqual(['Smiley', 'Christmas tree']);
    expect(stickerStatus(root)).toBe("This project's stickers could not be loaded.");
    buttonNamed(root, 'Add Smiley')?.click();
    await settle();

    const answer = new Subject<StickersResult>();
    client.onStickers = () => answer;
    buttonNamed(root, 'Try again')?.click();
    harness.detectChanges();
    expect(stickerStatus(root)).toBe('Loading the stickers...');
    expect(offered(root)).toEqual(['Smiley', 'Christmas tree']);
    expect(buttonNamed(root, 'Try again')).toBeNull();
    // The button is gone, so the focus stays with the stickers.
    expect(document.activeElement?.contains(buttonNamed(root, 'Add Smiley'))).toBe(true);
    expect(document.activeElement).not.toBe(document.body);

    answer.next({ builtIn: true, stickers: PROJECT_STICKERS });
    answer.complete();
    await settle();
    expect(offered(root)).toEqual(['Smiley', 'Christmas tree', 'Easter egg', 'Summer sale']);
    expect(stickerStatus(root)).toBe('');
    expect(stickerRows(root)).toEqual(['Smiley 1']);
    expect(client.stickerCalls).toHaveLength(2);
  });

  it('keeps the controls of a placed sticker that the project turns out not to offer', async () => {
    const client = new FakeTabappV2Client();
    client.onStickers = () => throwError(() => new ApiFailure({ kind: 'network' }));
    const { root, settle } = await openStep3(client);
    buttonNamed(root, 'Add Smiley')?.click();
    await settle();

    client.onStickers = () => of({ builtIn: false, stickers: [] });
    buttonNamed(root, 'Try again')?.click();
    await settle();
    expect(offered(root)).toEqual([]);
    expect(stickerRows(root)).toEqual(['Smiley 1']);
    expect(slideText(root)).toContain('Stickers: Smiley');

    buttonNamed(root, 'Remove Smiley 1')?.click();
    await settle();
    expect(root.querySelector('sb-sticker-editor')).toBeNull();
  });

  it('replaces the step with the sign-in message when the session has ended', async () => {
    const client = new FakeTabappV2Client();
    client.onStickers = () => throwError(() => new ApiFailure({ kind: 'unauthenticated' }));
    const { root } = await openStep3(client);

    expect(textOf(root.querySelector('h1'))).toBe('Your session has ended');
    expect(client.stickerCalls).toHaveLength(1);
  });

  it('draws a placed sticker on the slide as soon as its picture has loaded', async () => {
    const pictures: HTMLImageElement[] = [];
    vi.stubGlobal('Image', function () {
      const picture = document.createElement('img');
      pictures.push(picture);
      return picture;
    });
    const context = new RecordingContext();
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(context as unknown as null);
    try {
      const { root, settle } = await openStep3(clientWith());
      buttonNamed(root, 'Add Summer sale')?.click();
      await settle();
      expect(context.images).toEqual([]);

      const picture = pictures.find((p) => p.src === PROJECT_STICKERS[1].image);
      picture?.dispatchEvent(new Event('load'));
      await settle();
      expect(context.images.map((i) => i.source)).toEqual([picture]);
      const [, , width, height] = context.images[0].box;
      expect([width, height]).toEqual([100, 50]);
    } finally {
      getContext.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
