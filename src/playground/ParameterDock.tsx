import { useId } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { ControlSpec, ParamValue } from '../engine/contract';
import { NumberSlider } from '../ui/NumberSlider';
import { HudTooltip } from './HudTooltip';

interface ParameterDockProps {
  controls: ControlSpec[];
  values: Record<string, ParamValue>;
  onChange: (id: string, value: ParamValue) => void;
  onCollapse?(): void;
  showHeader?: boolean;
  tone?: 'default' | 'stage';
}

export function ParameterDock({
  controls,
  values,
  onChange,
  onCollapse,
  showHeader = true,
  tone = 'default',
}: ParameterDockProps) {
  const baseId = useId();
  const stage = tone === 'stage';
  const labelClass = stage ? 'text-sm font-semibold text-stage-text' : 'text-sm font-semibold';
  const selectClass = stage
    ? 'border-stage-border bg-[color-mix(in_oklch,var(--stage-glass)_70%,transparent)] text-stage-text focus-visible:border-stage-accent focus-visible:ring-stage-accent [&_svg]:text-stage-text-dim'
    : undefined;

  return (
    <TooltipProvider>
      <div className="flex min-h-0 flex-1 flex-col">
        {showHeader ? (
          <div className="flex items-center justify-between gap-2 pb-3">
            <p
              className={
                stage
                  ? 'font-display text-xs font-semibold tracking-[0.14em] text-stage-text-dim uppercase'
                  : 'font-display text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase'
              }
            >
              Parameters
            </p>
            {onCollapse ? (
              <HudTooltip label="Hide parameters">
                <Button
                  variant={stage ? 'hud' : 'ghost'}
                  size="icon-sm"
                  aria-label="Hide parameters"
                  onClick={onCollapse}
                >
                  <ChevronRight />
                </Button>
              </HudTooltip>
            ) : null}
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto pr-1">
          {controls.map((control) => {
            const value = values[control.id];
            const id = `${baseId}-${control.id}`;

            switch (control.kind) {
              case 'range':
                return (
                  <NumberSlider
                    key={control.id}
                    label={control.label}
                    value={typeof value === 'number' ? value : control.default}
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    unit={control.unit}
                    tone={tone}
                    onChange={(next) => onChange(control.id, next)}
                  />
                );
              case 'choice':
                return (
                  <div className="grid gap-2" key={control.id}>
                    <label className={labelClass} htmlFor={id}>
                      {control.label}
                    </label>
                    <Select
                      value={typeof value === 'string' ? value : control.default}
                      onValueChange={(next) => onChange(control.id, next)}
                    >
                      <SelectTrigger id={id} className={selectClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {control.options.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              case 'toggle':
                return (
                  <div
                    className="flex min-h-11 items-center justify-between gap-3"
                    key={control.id}
                  >
                    <label className={labelClass} htmlFor={id}>
                      {control.label}
                    </label>
                    <Switch
                      id={id}
                      tone={tone}
                      checked={typeof value === 'boolean' ? value : control.default}
                      onCheckedChange={(next) => onChange(control.id, next)}
                    />
                  </div>
                );
            }
          })}
        </div>
      </div>
    </TooltipProvider>
  );
}
