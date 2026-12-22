import { Component, DOCUMENT, ElementRef, inject, signal, viewChild } from '@angular/core';
import { BuildStoryState } from './build-story-state';
import { toLogo } from './logo';
import { checkPhotoFile, PhotoLoader } from './photo';

/** The optional product photo (or product logo) for the bottom right of the slide. */
@Component({
  selector: 'sb-product-photo-editor',
  template: `
    <label class="sb-field-label" for="product-photo-file"
      >Product photo <span class="optional">(optional)</span></label
    >
    <input
      #file
      id="product-photo-file"
      class="file"
      type="file"
      accept="image/*"
      aria-describedby="product-photo-help product-photo-error"
      (change)="onFile($event)"
    />
    <p class="sb-helper" id="product-photo-help">
      A product picture or logo. It goes at the bottom right of the slide.
    </p>
    <p class="error" id="product-photo-error" role="alert">{{ error() }}</p>
    @if (state.productPhoto(); as product) {
      <div class="chosen">
        <img [src]="product.data" [alt]="'Product photo: ' + product.name" />
        <button type="button" class="sb-button" (click)="remove()">Remove product photo</button>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
    }
    .sb-helper {
      margin: 0;
    }
    .optional {
      color: var(--muted);
      font-weight: 400;
    }
    .file {
      font: inherit;
      font-size: 14px;
      max-width: 100%;
    }
    .error {
      margin: 0;
      color: var(--danger-fg);
      font-size: 13px;
    }
    .error:empty {
      display: none;
    }
    .chosen {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .chosen img {
      max-width: 140px;
      height: 56px;
      object-fit: contain;
    }
  `,
})
export class ProductPhotoEditor {
  protected readonly state = inject(BuildStoryState);
  private readonly loader = inject(PhotoLoader);
  private readonly document = inject(DOCUMENT);
  private readonly file = viewChild.required<ElementRef<HTMLInputElement>>('file');

  protected readonly error = signal('');

  protected async onFile(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    if (!file) return;
    const problem = checkPhotoFile(file);
    if (problem) {
      this.error.set(problem);
      field.value = '';
      return;
    }
    try {
      const photo = await this.loader.load(file);
      const logo = toLogo(photo.source, photo, () => this.document.createElement('canvas'));
      this.state.productPhoto.set({ ...logo, name: photo.name });
      this.error.set('');
    } catch {
      this.error.set('This photo could not be opened. Choose another photo.');
      field.value = '';
    }
  }

  protected remove(): void {
    this.state.productPhoto.set(null);
    this.error.set('');
    const field = this.file().nativeElement;
    field.value = '';
    field.focus();
  }
}
