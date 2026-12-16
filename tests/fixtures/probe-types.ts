export interface ProbeOptions {
  width: number;
  height: number;
  padding: string;
}

export interface ProbeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ResizeCall {
  width: number;
  height: number;
  cameraAspect: number;
}

export interface ViewSnapshot {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  fullWidth: number;
  fullHeight: number;
}

export interface ProbeSnapshot {
  width: number;
  height: number;
  cameraAspect: number;
  canvasWidth: number;
  canvasHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  canvasTabIndex: number;
  canvasLabel: string | null;
  view: ViewSnapshot | null;
  playback: boolean[];
  tiers: string[];
  intensities: number[];
  insets: ProbeInsets | null;
  resizes: ResizeCall[];
}

export interface ProbeRead {
  count: number;
  mode: string;
}

export interface ProbeWindow extends Window {
  __probeHost: (options: ProbeOptions) => Promise<ProbeSnapshot>;
  __probeSnapshot: () => ProbeSnapshot;
  __probeResize: (width: number, height: number) => void;
  __probeSetInsets: (insets: ProbeInsets) => void;
  __probePause: () => void;
  __probeStart: () => void;
  __probeEnergy: (value: number) => void;
  __probeAction: (id: string, payload?: unknown) => void;
  __probeRead: () => ProbeRead;
}
