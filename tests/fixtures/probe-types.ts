export interface ProbeOptions {
  width: number;
  height: number;
  padding: string;
}

export interface ResizeCall {
  width: number;
  height: number;
  cameraAspect: number;
}

export interface ProbeSnapshot {
  width: number;
  height: number;
  cameraAspect: number;
  canvasWidth: number;
  canvasHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  stageWidth: number;
  stageHeight: number;
  resizes: ResizeCall[];
}

export interface ProbeWindow extends Window {
  __probeHost: (options: ProbeOptions) => Promise<ProbeSnapshot>;
  __probeSnapshot: () => ProbeSnapshot;
  __probeResize: (width: number, height: number) => void;
}
