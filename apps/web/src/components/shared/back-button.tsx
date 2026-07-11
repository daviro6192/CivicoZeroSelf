'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface Props {
  href?: string;
  label?: string;
}

export function BackButton({ href, label = 'Indietro' }: Props): ReactElement {
  const router = useRouter();

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        router.back();
      }}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
    >
      <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
