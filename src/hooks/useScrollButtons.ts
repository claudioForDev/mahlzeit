import { useCallback, useRef, useState } from 'react';

// Previous/next buttons for a horizontally scrolling list.
// The list itself stays a normal scroll container (swipe, trackpad, Tab, screen readers),
// the buttons are an extra for mouse users.
export function useScrollButtons() {
  const elementRef = useRef<HTMLElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // Callback ref: React calls it when the element appears and the returned
  // cleanup when it disappears (React 19), so listeners always match the element
  const ref = useCallback((element: HTMLElement | null) => {
    elementRef.current = element;
    if (!element) return;

    // 1px tolerance: scroll positions can be fractional
    const update = () => {
      setCanPrev(element.scrollLeft > 1);
      setCanNext(
        element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      );
    };

    element.addEventListener('scroll', update, { passive: true });
    // Also runs once right after observe, and again when the width changes
    // (e.g. rotating the phone or resizing the window)
    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
      elementRef.current = null;
    };
  }, []);

  // Scroll by one item (width of the first child plus the gap).
  // Smooth scrolling comes from CSS, so it respects prefers-reduced-motion.
  const scrollByItem = useCallback((direction: 1 | -1) => {
    const element = elementRef.current;
    const item = element?.firstElementChild;
    if (!element || !(item instanceof HTMLElement)) return;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    element.scrollBy({ left: direction * (item.offsetWidth + gap) });
  }, []);

  return { ref, canPrev, canNext, scrollByItem };
}
