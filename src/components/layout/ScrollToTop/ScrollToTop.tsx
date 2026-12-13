import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// A new page starts at the top. Without this, the scroll position of the
// previous page stays (BrowserRouter doesn't reset it).
// Not on back/forward (POP): there the browser restores the old position.
// Only the path counts, so changing a filter or search (query string) doesn't jump to the top.
export function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}
