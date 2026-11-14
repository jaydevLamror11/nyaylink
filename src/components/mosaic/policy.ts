export interface MosaicCapabilities {
  reducedMotion: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
}
/** Pure policy so low-resource behaviour can be checked without ever initialising a renderer. */
export function staticReason({ reducedMotion, hardwareConcurrency, deviceMemory, saveData }: MosaicCapabilities) {
  if (reducedMotion) return 'reduced-motion';
  if (saveData) return 'save-data';
  if (typeof hardwareConcurrency === 'number' && hardwareConcurrency <= 4) return 'low-cpu';
  if (typeof deviceMemory === 'number' && deviceMemory <= 4) return 'low-memory';
  return null;
}
