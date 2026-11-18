/**
 * Tilt steering from the browser's standard `deviceorientation` event — no native bridge.
 *
 * - **Permission:** iOS asks the user once; `enable()` must run inside a tap. Android grants it.
 * - **Landscape:** the left-right tilt is `beta` (sign depends on which side is down); portrait uses `gamma`.
 * - **Calibration:** the angle when tilt is turned on counts as level, so any comfortable grip works.
 * - `value()` is −1…1 (full speed at ±MAX_DEG), with a small dead zone so a still phone stays still.
 */
const MAX_DEG = 22;
const DEAD_DEG = 2.5;

let raw = 0;
let zero: number | null = null;
let on = false;

const angleOf = (e: DeviceOrientationEvent): number => {
  const a = (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) as number;
  const beta = e.beta ?? 0;
  const gamma = e.gamma ?? 0;
  if (a === 90) return beta;
  if (a === -90 || a === 270) return -beta;
  return gamma;
};

const onOrientation = (e: DeviceOrientationEvent): void => {
  if (e.beta === null && e.gamma === null) return;
  raw = angleOf(e);
  if (zero === null) zero = raw;
};

type PermissionApi = { requestPermission?: () => Promise<'granted' | 'denied'> };

export const Tilt = {
  isSupported: (): boolean => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
  isOn: (): boolean => on,
  /** Call from a tap. Resolves false when the user or the device says no. */
  enable: async (): Promise<boolean> => {
    if (!Tilt.isSupported()) return false;
    const api = DeviceOrientationEvent as unknown as PermissionApi;
    if (typeof api.requestPermission === 'function') {
      try {
        if ((await api.requestPermission()) !== 'granted') return false;
      } catch {
        return false;
      }
    }
    zero = null;
    window.addEventListener('deviceorientation', onOrientation);
    on = true;
    return true;
  },
  disable: (): void => {
    window.removeEventListener('deviceorientation', onOrientation);
    on = false;
  },
  recenter: (): void => {
    zero = raw;
  },
  /** True once a reading has arrived (a laptop "supports" the event but never fires it). */
  hasReading: (): boolean => zero !== null,
  value: (): number => {
    if (!on || zero === null) return 0;
    const d = raw - zero;
    if (Math.abs(d) < DEAD_DEG) return 0;
    return Math.max(-1, Math.min(1, (d - Math.sign(d) * DEAD_DEG) / (MAX_DEG - DEAD_DEG)));
  },
};
