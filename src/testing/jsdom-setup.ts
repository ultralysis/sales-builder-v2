import { RecordingContext } from './recording-canvas';

// jsdom has no layout, so it lacks scrollIntoView. Angular Aria's listbox scrolls the active option into
// view as the arrow keys move; in tests there is nothing to scroll, so a no-op stands in.
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => undefined;
}

// jsdom has no canvas either: a recording context stands in, so the Step 3 slide preview can draw
// (texts are recorded, text is measured as half the font size per character).
HTMLCanvasElement.prototype.getContext = function getContext() {
  return new RecordingContext() as unknown as CanvasRenderingContext2D;
} as unknown as typeof HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.toDataURL = function toDataURL(type = 'image/png') {
  return `data:${type};base64,UkVDT1JERUQ=`;
};

// The app is also served over plain HTTP (http://ult.loc), where browsers leave out secure-context
// features such as crypto.randomUUID. Tests run without it too, so a direct use fails here first.
Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
