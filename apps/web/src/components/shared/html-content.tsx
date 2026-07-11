'use client';

import { type ReactElement, useMemo } from 'react';
import DOMPurify from 'dompurify';

interface HtmlContentProps {
  html: string;
  className?: string;
}

export function HtmlContent({ html, className }: HtmlContentProps): ReactElement {
  const sanitized = useMemo(() => {
    if (typeof window === 'undefined') {
      return '';
    }
    return DOMPurify.sanitize(html);
  }, [html]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: sanitized }} />;
}
