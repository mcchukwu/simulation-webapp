import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import type { SimulationEntry } from '../content/types';
import type { ParamValue, Preset, SimUiComponent, SimUiProps } from '../engine/contract';
import type { QualityTier } from '../engine/quality';
import type { StageNeighbour } from './StageEdgeNav';

export interface CustomStageUi {
  Component: SimUiComponent;
  props: SimUiProps;
}

export interface StageHudProps {
  entry: SimulationEntry;
  ready: boolean;
  tier: QualityTier;
  playing: boolean;
  params: Record<string, ParamValue>;
  onParamChange(id: string, value: ParamValue): void;
  onTogglePlay(): void;
  onReset(): void;
  presetsOpen: boolean;
  onPresetsOpenChange(open: boolean): void;
  onApplyPreset(preset: Preset): void;
  infoOpen: boolean;
  onInfoOpenChange(open: boolean): void;
  mobileSheetOpen: boolean;
  onMobileSheetOpenChange(open: boolean): void;
  dockCollapsed: boolean;
  onDockCollapsedChange(collapsed: boolean): void;
  isDesktop: boolean;
  visible: boolean;
  hudRef: RefObject<HTMLDivElement | null>;
  onPointerOver(): void;
  onPointerOut(event: ReactPointerEvent<HTMLDivElement>): void;
  topRef: RefObject<HTMLDivElement | null>;
  dockRef: RefObject<HTMLDivElement | null>;
  bottomRef: RefObject<HTMLDivElement | null>;
  canFullscreen: boolean;
  isFullscreen: boolean;
  onToggleFullscreen(): void;
  previous: StageNeighbour | null;
  next: StageNeighbour | null;
  onNavigateSimulation(slug: string): void;
  customUi: CustomStageUi | null;
  hideDefaultControls: boolean;
}
