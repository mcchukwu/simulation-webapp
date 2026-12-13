import { SECTIONS, SECTION_GROUPS } from './data';

const LINK_CLASS =
  'flex min-h-11 items-center rounded-md px-2 text-sm text-muted-foreground no-underline transition-colors hover:bg-[color-mix(in_oklch,var(--glass)_70%,transparent)] hover:text-foreground';

const CHIP_CLASS =
  'inline-flex min-h-11 shrink-0 items-center rounded-full border border-border/60 px-3 text-sm whitespace-nowrap text-muted-foreground no-underline transition-colors hover:border-[color-mix(in_oklch,var(--accent)_55%,transparent)] hover:text-foreground';

export function IndexNav() {
  return (
    <>
      <nav
        aria-label="Style guide sections"
        className="glass sticky top-[calc(var(--header-height)_+_0.75rem)] z-20 min-w-0 p-2 lg:hidden"
      >
        <div className="flex gap-2 overflow-x-auto">
          {SECTIONS.map((section) => (
            <a key={section.id} className={CHIP_CLASS} href={`#${section.id}`}>
              {section.label}
            </a>
          ))}
        </div>
      </nav>

      <nav
        aria-label="Style guide sections"
        className="glass sticky top-[calc(var(--header-height)_+_1.5rem)] hidden max-h-[calc(100dvh_-_var(--header-height)_-_3rem)] min-w-0 overflow-y-auto p-4 lg:block"
      >
        <p className="px-2 pb-2 font-display text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          On this page
        </p>
        {SECTION_GROUPS.map((group) => {
          const items = SECTIONS.filter((section) => section.group === group);
          return (
            <div
              className="grid gap-0.5 border-t border-border/40 py-2 first:border-t-0"
              key={group}
            >
              {items.length > 1 ? (
                <p className="px-2 py-1 font-mono text-[11px] text-muted-foreground">{group}</p>
              ) : null}
              <ul className="grid list-none gap-0.5 p-0">
                {items.map((section) => (
                  <li key={section.id}>
                    <a className={LINK_CLASS} href={`#${section.id}`}>
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
    </>
  );
}
