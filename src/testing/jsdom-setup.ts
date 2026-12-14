// jsdom has no layout, so it lacks scrollIntoView. Angular Aria's listbox scrolls the active option into
// view as the arrow keys move; in tests there is nothing to scroll, so a no-op stands in.
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => undefined;
}
