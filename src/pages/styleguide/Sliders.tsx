import { useState } from 'react';
import { NumberSlider } from '../../ui/NumberSlider';
import { Section } from './Section';

export function SlidersSection() {
  const [speed, setSpeed] = useState(1);
  const [gravity, setGravity] = useState(9.81);
  const [angle, setAngle] = useState(-45);

  return (
    <Section
      id="sg-sliders"
      title="Number slider"
      description="A 220 to 300 px track for broad changes, with an editable box for exact values. Type a number and press Enter or leave the field: it snaps to the step and stays inside the range. Escape restores the current value. These three are live."
    >
      <div className="grid w-full max-w-[420px] gap-6">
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
    </Section>
  );
}
