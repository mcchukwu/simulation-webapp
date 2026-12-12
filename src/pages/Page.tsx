import type { ReactNode } from 'react';

interface PageProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
}

export function Page({ eyebrow, title, children }: PageProps) {
  return (
    <article className="page">
      <p className="page__eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </article>
  );
}
