import "@testing-library/jest-dom/vitest";

// jsdom doesn't implement <dialog>'s showModal() and close() yet. These stand-ins only toggle
// the open attribute and fire the close event, which is enough to test what the dialog shows.
// (Focus trapping and Esc are the browser's job and aren't tested here.)
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};
