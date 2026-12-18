import { onBeforeMount, watch } from 'vue';

import './scroll-lock.scss';

const DOCUMENT_SCROLL_LOCK_CLASS = 'y-scroll-lock';
const DOCUMENT_SCROLL_X = '--y-scroll-lock-x';
const DOCUMENT_SCROLL_Y = '--y-scroll-lock-y';
const DOCUMENT_SCROLLBAR_WIDTH = '--y-scroll-lock-scrollbar-width';
let scrollLockCount = 0;
let restoreDocumentScroll: (() => void) | undefined;

function lockDocumentScroll() {
  if (scrollLockCount === 0) {
    const html = document.documentElement;
    const { scrollX, scrollY, innerWidth } = window;

    html.style.setProperty(DOCUMENT_SCROLL_X, `${-scrollX}px`);
    html.style.setProperty(DOCUMENT_SCROLL_Y, `${-scrollY}px`);
    html.style.setProperty(
      DOCUMENT_SCROLLBAR_WIDTH,
      `${innerWidth - html.clientWidth}px`,
    );
    html.classList.add(DOCUMENT_SCROLL_LOCK_CLASS);

    restoreDocumentScroll = () => {
      html.classList.remove(DOCUMENT_SCROLL_LOCK_CLASS);
      html.style.removeProperty(DOCUMENT_SCROLL_X);
      html.style.removeProperty(DOCUMENT_SCROLL_Y);
      html.style.removeProperty(DOCUMENT_SCROLLBAR_WIDTH);
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    };
  }

  scrollLockCount++;
  return () => {
    scrollLockCount--;
    if (scrollLockCount === 0) {
      restoreDocumentScroll?.();
      restoreDocumentScroll = undefined;
    }
  };
}

export function useDocumentScrollLock(shouldLock: () => boolean) {
  onBeforeMount(() => {
    watch(
      shouldLock,
      (enabled, _, onCleanup) => {
        if (enabled) onCleanup(lockDocumentScroll());
      },
      { immediate: true },
    );
  });
}
