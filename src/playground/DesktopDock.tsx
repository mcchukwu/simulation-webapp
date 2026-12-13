import type { RefObject } from 'react';
import { ChevronLeft } from 'lucide-react';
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
      className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-4 bottom-[5.5rem] sm:right-6"
    >
      {collapsed ? (
        <div className="glass pointer-events-auto p-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Show parameters"
            onClick={() => onCollapsedChange(false)}
          >
            <ChevronLeft />
          </Button>
        </div>
      ) : (
        <div
          data-slot="parameter-dock"
          className="glass pointer-events-auto flex h-fit max-h-full w-[320px] max-w-[calc(100vw_-_2rem)] flex-col p-3"
        >
          <ParameterDock
            controls={controls}
            values={values}
            onChange={onChange}
            onCollapse={() => onCollapsedChange(true)}
          />
        </div>
      )}
    </div>
  );
}
