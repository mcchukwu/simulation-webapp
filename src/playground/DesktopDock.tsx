import type { RefObject } from 'react';
import { PanelRightOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue } from '../engine/contract';
import { ParameterDock } from './ParameterDock';

interface DesktopDockProps {
  containerRef: RefObject<HTMLDivElement | null>;
  controls: ControlSpec[];
  values: Record<string, ParamValue>;
  onChange: (id: string, value: ParamValue) => void;
  collapsed: boolean;
  onCollapsedChange(collapsed: boolean): void;
}

/** The right-hand parameter dock, with its collapsed tab. */
export function DesktopDock({
  containerRef,
  controls,
  values,
  onChange,
  collapsed,
  onCollapsedChange,
}: DesktopDockProps) {
  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute top-[5.5rem] right-4 bottom-[5.25rem]"
    >
      {collapsed ? (
        <div className="glass-overlay pointer-events-auto p-1">
          <Button
            variant="hud"
            size="icon"
            aria-label="Show parameters"
            title="Show parameters"
            onClick={() => onCollapsedChange(false)}
          >
            <PanelRightOpen />
          </Button>
        </div>
      ) : (
        <div
          data-slot="parameter-dock"
          className="glass-overlay hud-frame pointer-events-auto flex h-full w-[320px] max-w-[calc(100vw_-_2rem)] flex-col p-4"
        >
          <ParameterDock
            controls={controls}
            values={values}
            onChange={onChange}
            onCollapse={() => onCollapsedChange(true)}
            tone="stage"
          />
        </div>
      )}
    </div>
  );
}
