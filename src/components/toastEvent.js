export const toastEvent = new EventTarget();

export const toast = (message, type = 'error') => {
  toastEvent.dispatchEvent(new CustomEvent('toast', { detail: { message, type } }));
};
