import { buttonNamed, byLabel, press, resetLocation, textOf } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';

function stickerRows(root: HTMLElement): string[] {
  return [...root.querySelectorAll('[data-testid="sticker-name"]')].map((n) => textOf(n));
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
    expect(slideText(root)).toContain('Stickers: smiley, Christmas tree');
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
});
