import { LANDING_FRAME } from './landing-frame.generated';
/** Server-rendered original vector frame: no first-frame image download or client renderer is required. */
export function LandingMosaicFrame() {
  return <div className="mosaic-static" dangerouslySetInnerHTML={{__html:LANDING_FRAME}} />;
}
