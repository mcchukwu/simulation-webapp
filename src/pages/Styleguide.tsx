import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from '../app/icons';
import { COLOUR_TOKENS } from '../design/colours';
import { useTheme } from '../theme/useTheme';
import { NumberSlider } from '../ui/NumberSlider';
import { Page } from './Page';
import './styleguide.css';

interface TypeToken {
  token: string;
  use: string;
  text: string;
  body?: boolean;
}

const TYPE_TOKENS: TypeToken[] = [
  { token: 'display', use: 'Home headline', text: 'Play with how the world works.' },
  { token: '3xl', use: 'Page title', text: 'Style guide' },
  { token: '2xl', use: 'Section title', text: 'Colour' },
  { token: 'xl', use: 'Card title', text: 'The Lorenz attractor' },
  { token: 'lg', use: 'Lede', text: 'A free library of interactive simulations.' },
  {
    token: 'base',
    use: 'Body',
    text: 'The quick brown fox jumps over the lazy dog.',
    body: true,
  },
  { token: 'sm', use: 'Control label', text: 'Trail length', body: true },
  { token: 'xs', use: 'Caption', text: 'Updated a moment ago', body: true },
];

const BUTTON_VARIANTS = [
  { name: 'Primary', className: 'btn-primary' },
  { name: 'Secondary', className: 'btn-secondary' },
  { name: 'Ghost', className: 'btn-ghost' },
];

const BUTTON_STATES = ['Default', 'Hover', 'Active', 'Disabled'];

const CHIP_OPTIONS = ['Chaos', 'Life and swarms', 'Waves and light'];

const BADGES = [
  { label: 'Neutral', className: '' },
  { label: 'Chaos', className: 'badge--accent' },
  { label: 'Stable', className: 'badge--success' },
  { label: 'Careful', className: 'badge--warning' },
  { label: 'Broken', className: 'badge--danger' },
  { label: 'New', className: 'badge--info' },
];

function useColourValues(theme: string): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of COLOUR_TOKENS) {
      next[token] = styles.getPropertyValue(`--${token}`).trim();
    }
    // The computed values live in the DOM, so this effect is the sync point.
    // oxlint-disable-next-line react/set-state-in-effect
    setValues(next);
  }, [theme]);

  return values;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

export function Styleguide() {
  const { theme, toggleTheme } = useTheme();
  const colours = useColourValues(theme);
  const reducedMotion = usePrefersReducedMotion();
  const [selectedChips, setSelectedChips] = useState<string[]>(['Chaos']);
  const [speed, setSpeed] = useState(1);
  const [gravity, setGravity] = useState(9.81);
  const [angle, setAngle] = useState(-45);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  function toggleChip(chip: string) {
    setSelectedChips((current) =>
      current.includes(chip) ? current.filter((item) => item !== chip) : [...current, chip],
    );
  }

  return (
    <Page eyebrow="Reference" title="Style guide">
      <p className="page__lede">
        Every colour, type size and control in the interface, drawn from the same tokens the app
        uses. Change the theme and the whole page follows.
      </p>

      <div className="glass sg-toolbar">
        <div>
          <p className="sg-toolbar__title">Viewing the {theme} theme</p>
          <p className="sg-toolbar__hint">
            Both themes are checked for contrast. Switch here, or from the top bar, and the header
            stays in step.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={toggleTheme}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          Switch to {nextTheme}
        </button>
      </div>

      <section className="sg-section" aria-labelledby="sg-colour">
        <header className="sg-section__head">
          <h2 id="sg-colour">Colour</h2>
          <p>
            Colour roles, not raw values. Components ask for a role and the theme decides the hex,
            so a new theme never needs a component change.
          </p>
        </header>
        <ul className="sg-swatches">
          {COLOUR_TOKENS.map((token) => (
            <li className="sg-swatch" key={token}>
              <span
                className="sg-swatch__chip"
                style={{ background: `var(--${token})` }}
                aria-hidden="true"
              />
              <span className="sg-swatch__meta">
                <code>--{token}</code>
                <span>{colours[token] ?? '...'}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="sg-section" aria-labelledby="sg-type">
        <header className="sg-section__head">
          <h2 id="sg-type">Type scale</h2>
          <p>
            Space Grotesk for headings, the system font for reading. Sizes are rem based, so the
            browser text size still wins.
          </p>
        </header>
        <ul className="sg-type">
          {TYPE_TOKENS.map((type) => (
            <li className="sg-type__row" key={type.token}>
              <span className="sg-type__meta">
                <code>--type-{type.token}</code>
                <span>{type.use}</span>
              </span>
              <span
                className={type.body ? 'sg-type__sample sg-type__sample--body' : 'sg-type__sample'}
                style={{ fontSize: `var(--type-${type.token})` }}
              >
                {type.text}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="sg-section" aria-labelledby="sg-buttons">
        <header className="sg-section__head">
          <h2 id="sg-buttons">Buttons</h2>
          <p>
            Three variants at four states. Hover and active are simulated here so they are visible
            on a touch screen; the real controls use the same styles.
          </p>
        </header>
        <div className="sg-buttons">
          {BUTTON_VARIANTS.map((variant) => (
            <div className="sg-button-row" key={variant.name}>
              <span className="sg-button-row__label">{variant.name}</span>
              <div className="sg-button-row__states">
                {BUTTON_STATES.map((state) => (
                  <button
                    key={state}
                    type="button"
                    className={`btn ${variant.className}${
                      state === 'Hover' || state === 'Active' ? ` sg-is-${state.toLowerCase()}` : ''
                    }`}
                    disabled={state === 'Disabled'}
                  >
                    {state}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="sg-section" aria-labelledby="sg-focus">
        <header className="sg-section__head">
          <h2 id="sg-focus">Focus ring</h2>
          <p>
            A 2 px outline in the focus colour with a 3 px offset. It appears for keyboard use and
            never relies on colour alone. Tab through this page to see it on every control.
          </p>
        </header>
        <div className="sg-focus">
          <button type="button" className="btn btn-primary sg-is-focused">
            Focused control
          </button>
          <p className="sg-note">Sample outline shown without clicking.</p>
        </div>
      </section>

      <section className="sg-section" aria-labelledby="sg-chips">
        <header className="sg-section__head">
          <h2 id="sg-chips">Chips</h2>
          <p>
            Pressable filters. Selection uses a border and a tint, plus <code>aria-pressed</code>{' '}
            for assistive technology. These three are live.
          </p>
        </header>
        <div className="sg-chips" role="group" aria-label="Category filter example">
          {CHIP_OPTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              className="chip"
              aria-pressed={selectedChips.includes(chip)}
              onClick={() => toggleChip(chip)}
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      <section className="sg-section" aria-labelledby="sg-badges">
        <header className="sg-section__head">
          <h2 id="sg-badges">Badges</h2>
          <p>
            Small non-interactive labels for status, difficulty and category. The tone sets the
            colour; the text always carries the meaning.
          </p>
        </header>
        <div className="sg-badges">
          {BADGES.map((badge) => (
            <span key={badge.label} className={`badge ${badge.className}`.trim()}>
              {badge.label}
            </span>
          ))}
        </div>
      </section>

      <section className="sg-section" aria-labelledby="sg-glass">
        <header className="sg-section__head">
          <h2 id="sg-glass">Glass panel</h2>
          <p>
            The surface behind HUD docks and drawers: a translucent fill, a thin border and a
            backdrop blur. It must stay readable over the busiest scene.
          </p>
        </header>
        <div className="sg-glass-stage">
          <div className="glass sg-glass">
            <p className="sg-glass__eyebrow">HUD panel</p>
            <h3>Trail length</h3>
            <p>
              A panel floats over the scene without hiding it. Text and controls keep their contrast
              against whatever is behind.
            </p>
            <div className="sg-glass__actions">
              <button type="button" className="btn btn-primary">
                Play
              </button>
              <button type="button" className="btn btn-secondary">
                Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="sg-section" aria-labelledby="sg-motion">
        <header className="sg-section__head">
          <h2 id="sg-motion">Motion</h2>
          <p>
            Motion uses the duration and easing tokens and animates transform and opacity only. The
            demo loops; with reduced motion on, it stays still.
          </p>
        </header>
        <div className="sg-motion" aria-hidden="true">
          <span className="sg-motion__dot" />
        </div>
        <p className="sg-note">
          Reduced motion is {reducedMotion ? 'on' : 'off'}. Fast: 140 ms, base: 240 ms, slow: 420
          ms.
        </p>
      </section>

      <section className="sg-section" aria-labelledby="sg-sliders">
        <header className="sg-section__head">
          <h2 id="sg-sliders">Number slider</h2>
          <p>
            A 220 to 300 px track for broad changes, with an editable box for exact values. Type a
            number and press Enter or leave the field: it snaps to the step and stays inside the
            range. Escape restores the current value. These three are live.
          </p>
        </header>
        <div className="sg-sliders">
          <NumberSlider
            label="Speed"
            value={speed}
            min={0.1}
            max={4}
            step={0.1}
            unit="×"
            onChange={setSpeed}
          />
          <NumberSlider
            label="Gravity"
            value={gravity}
            min={0}
            max={25}
            step={0.01}
            unit="m/s²"
            onChange={setGravity}
          />
          <NumberSlider
            label="Launch angle"
            value={angle}
            min={-90}
            max={90}
            step={1}
            unit="°"
            onChange={setAngle}
          />
        </div>
      </section>
    </Page>
  );
}
