// Metres, seconds and radians. Separate from manual driving's city speed limit.
import { VEHICLE } from './VehicleTuning.js';
export const NAVIGATION = Object.freeze({
  ...VEHICLE.auto,
  lookaheadBase: 1.7, lookaheadSpeed: .5, lookaheadMin: 2, lookaheadMax: 4.5,
  parkingTolerance: .32, parkingSpeed: .045, parkingHeadingTolerance: .3, parkingBrakeReserve: .45,
  cornerTrim: 4.5, sampleSpacing: .65, deviationTolerance: 3,
  replanDelay: .8, blockedTimeout: 1.5, stallTimeout: 7, maxReplans: 3,
});
