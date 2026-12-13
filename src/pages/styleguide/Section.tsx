import type { ReactNode } from 'react';

export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-border/60 pt-8" aria-labelledby={id}>
      <header className="grid gap-2">
        <h2 id={id} className="scroll-mt-36 text-2xl lg:scroll-mt-28">
          {title}
        </h2>
        <p className="max-w-[70ch] text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  );
}
