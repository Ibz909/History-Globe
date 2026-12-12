import { useEffect } from 'react';

/** Sets the browser tab title ("Battle of Hastings — TimeByGlobe"); the home page gets the
 * full name. */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} — TimeByGlobe` : 'TimeByGlobe — Interactive World History';
  }, [title]);
}
