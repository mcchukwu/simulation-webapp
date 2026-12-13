import type { SimMeta } from '../engine/contract';

/** The written material shared by the info drawer and the reading column. */
export function AboutSimulation({ meta }: { meta: SimMeta }) {
  return (
    <div className="grid gap-6">
      <section className="grid gap-2">
        <h3 className="text-lg">About</h3>
        <p className="text-muted-foreground">{meta.about ?? meta.summary}</p>
      </section>

      {meta.howToPlay ? (
        <section className="grid gap-2">
          <h3 className="text-lg">How to play</h3>
          <p className="text-muted-foreground">{meta.howToPlay}</p>
        </section>
      ) : null}

      {meta.assumptions && meta.assumptions.length > 0 ? (
        <section className="grid gap-2">
          <h3 className="text-lg">Assumptions</h3>
          <ul className="grid list-disc gap-1 pl-5 text-muted-foreground">
            {meta.assumptions.map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
