import type { ReactNode } from 'react';

interface PageProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
}

export function Page({ eyebrow, title, children }: PageProps) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <p className="font-display text-sm font-semibold tracking-[0.12em] text-primary uppercase">
        {eyebrow}
      </p>
      <h1 className="text-3xl">{title}</h1>
      {children}
    </article>
  );
}
