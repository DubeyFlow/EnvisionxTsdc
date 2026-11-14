/* Small shared toast. The only global notification surface on the site. */
export function createToast(element) {
  if (!element) return () => {};
  let timer = 0;
  return function toast(message, { duration = 3200 } = {}) {
    if (!message) return;
    element.textContent = message;
    element.classList.add('is-on');
    clearTimeout(timer);
    timer = window.setTimeout(() => element.classList.remove('is-on'), duration);
  };
}

/* Shared singleton used by the homepage and the campus explorer. The module
   is loaded after the document is parsed, so the toast element exists. */
export const toast = createToast(
  typeof document !== 'undefined' ? document.getElementById('toast') : null
);

export default createToast;
