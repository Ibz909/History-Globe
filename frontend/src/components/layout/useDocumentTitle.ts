import { useEffect } from 'react';

/** Sets the browser tab title ("Battle of Hastings — History Globe"). */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} — History Globe` : 'History Globe';
  }, [title]);
}
