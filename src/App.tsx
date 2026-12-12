import './App.css';

function App() {
  return (
    <main className="preview">
      <p className="preview__eyebrow">Simulation Lab</p>
      <h1 className="preview__title">Play with how the world works.</h1>
      <p className="preview__lede">
        A free library of interactive 3D simulations. This page is a temporary preview of the design
        tokens and base styles while the real layout is built.
      </p>

      <section className="glass preview__panel" aria-labelledby="panel-title">
        <h2 id="panel-title">Glass panel</h2>
        <p>
          Translucent surface with a thin light border and a soft blur. Buttons use the same
          spacing, radius and motion tokens.
        </p>
        <div className="preview__row">
          <button type="button" className="btn btn-primary">
            Primary
          </button>
          <button type="button" className="btn btn-secondary">
            Secondary
          </button>
          <button type="button" className="btn btn-ghost">
            Ghost
          </button>
        </div>
      </section>

      <p className="sr-only">
        This paragraph is hidden visually but stays available to screen readers.
      </p>
    </main>
  );
}

export default App;
