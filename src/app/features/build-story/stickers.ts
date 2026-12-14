import { Service, signal } from '@angular/core';
import { StickerKind } from './slide';

/** The sticker drawings, made for this app: a smiley (10:9) and a Christmas tree (1:1). */
const SVG: Record<StickerKind, string> = {
  smiley:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 90">' +
    '<circle cx="50" cy="45" r="41" fill="#FFD23F" stroke="#D99A00" stroke-width="4"/>' +
    '<ellipse cx="35" cy="35" rx="6" ry="9" fill="#3B2A1A"/><ellipse cx="65" cy="35" rx="6" ry="9" fill="#3B2A1A"/>' +
    '<path d="M27 54 Q50 78 73 54" fill="none" stroke="#3B2A1A" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="24" cy="54" r="6" fill="#F28B82" opacity=".7"/><circle cx="76" cy="54" r="6" fill="#F28B82" opacity=".7"/>' +
    '</svg>',
  tree:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    '<rect x="44" y="80" width="12" height="16" rx="2" fill="#6D4C41"/>' +
    '<polygon points="50,14 80,50 64,50 88,82 12,82 36,50 20,50" fill="#2E7D32" stroke="#1B5E20" stroke-width="3" stroke-linejoin="round"/>' +
    '<polygon points="50,2 54,11 64,11 56,17 59,27 50,21 41,27 44,17 36,11 46,11" fill="#FFC107" stroke="#E0A000" stroke-width="1.5"/>' +
    '<circle cx="42" cy="44" r="4" fill="#E53935"/><circle cx="60" cy="58" r="4" fill="#1E88E5"/>' +
    '<circle cx="36" cy="70" r="4" fill="#FDD835"/><circle cx="66" cy="74" r="4" fill="#E53935"/>' +
    '</svg>',
};

export const STICKER_NAMES: Record<StickerKind, string> = { smiley: 'Smiley', tree: 'Christmas tree' };
export const MAX_STICKERS = 6;

/** A sticker as a data URL, for the PowerPoint and the canvas. */
export function stickerDataUrl(kind: StickerKind): string {
  return `data:image/svg+xml;base64,${btoa(SVG[kind])}`;
}

/** Loads the sticker drawings as images for the canvas; `loaded` turns true once both can be drawn. */
@Service()
export class StickerImages {
  readonly loaded = signal(false);
  readonly images: Record<StickerKind, HTMLImageElement | null> = { smiley: null, tree: null };

  constructor() {
    if (typeof Image === 'undefined') return;
    let pending = 2;
    for (const kind of ['smiley', 'tree'] as const) {
      const image = new Image();
      image.onload = () => {
        this.images[kind] = image;
        if (--pending === 0) this.loaded.set(true);
      };
      image.src = stickerDataUrl(kind);
    }
  }
}
