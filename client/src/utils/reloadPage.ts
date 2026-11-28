// Full page load of the home page, so every view fetches fresh data.
// In its own module so tests can replace it (jsdom can't navigate).
export function reloadPage() {
  window.location.assign("/");
}
