import type { Level } from './types.ts';

export interface PlayableEntry {
  playable: true;
  id: string;
  title: string;
  /** How many goals the level has, so the map can show progress without loading it. */
  goals: number;
  load: () => Promise<Level>;
}

export interface PlannedEntry {
  playable: false;
  title: string;
  /** One line on what the player does. Enough to start building from. */
  idea: string;
}

export type LevelEntry = PlayableEntry | PlannedEntry;

export const planned = (title: string, idea: string): PlannedEntry => ({ playable: false, title, idea });

const ready = (id: string, title: string, goals: number, load: () => Promise<{ default: Level }>): PlayableEntry => ({
  playable: true,
  id,
  title,
  goals,
  load: () => load().then((module) => module.default),
});

/**
 * Every playable level. Courses point at these, so one level can appear in
 * several courses. The code loads only when a level is opened.
 */
export const levels = {
  twoWaysThere: ready('two-ways-there', 'Two ways there', 3, () => import('./two-ways-there.ts')),
  meetInTheMiddle: ready('meet-in-the-middle', 'Meet in the middle', 3, () => import('./meet-in-the-middle.ts')),
  traceTheGraph: ready('trace-the-graph', 'Trace the graph', 3, () => import('./trace-the-graph.ts')),
  justBeforeItSlips: ready('just-before-it-slips', 'Just before it slips', 3, () => import('./just-before-it-slips.ts')),
  unevenPulley: ready('uneven-pulley', 'Uneven pulley', 3, () => import('./uneven-pulley.ts')),
  bankedTurn: ready('banked-turn', 'Banked turn', 3, () => import('./banked-turn.ts')),
  allTheWayAround: ready('all-the-way-around', 'All the way around', 3, () => import('./all-the-way-around.ts')),
  springIntoIt: ready('spring-into-it', 'Spring into it', 3, () => import('./spring-into-it.ts')),
  sameHillLessTime: ready('same-hill-less-time', 'Same hill, less time', 3, () => import('./same-hill-less-time.ts')),
  deadStop: ready('dead-stop', 'Dead stop', 3, () => import('./dead-stop.ts')),
  softLanding: ready('soft-landing', 'Soft landing', 3, () => import('./soft-landing.ts')),
  stickOrBounce: ready('stick-or-bounce', 'Stick or bounce', 3, () => import('./stick-or-bounce.ts')),
  balancingAct: ready('balancing-act', 'Balancing act', 3, () => import('./balancing-act.ts')),
  whereToPush: ready('where-to-push', 'Where to push', 3, () => import('./where-to-push.ts')),
  hoopAgainstDisk: ready('hoop-against-disk', 'Hoop against disk', 3, () => import('./hoop-against-disk.ts')),
  armsIn: ready('arms-in', 'Arms in', 3, () => import('./arms-in.ts')),
  keepTheBeat: ready('keep-the-beat', 'Keep the beat', 3, () => import('./keep-the-beat.ts')),
  twoSprings: ready('two-springs', 'Two springs', 3, () => import('./two-springs.ts')),
  barelyFloating: ready('barely-floating', 'Barely floating', 3, () => import('./barely-floating.ts')),
  whichHoleWins: ready('which-hole-wins', 'Which hole wins', 3, () => import('./which-hole-wins.ts')),
  pinchTheHose: ready('pinch-the-hose', 'Pinch the hose', 3, () => import('./pinch-the-hose.ts')),
  aroundTheLoop: ready('around-the-loop', 'Around the loop', 3, () => import('./around-the-loop.ts')),
  threadTheField: ready('thread-the-field', 'Thread the field', 3, () => import('./thread-the-field.ts')),
  threeEqualLamps: ready('three-equal-lamps', 'Three equal lamps', 3, () => import('./three-equal-lamps.ts')),
  bendIt: ready('bend-it', 'Bend it', 3, () => import('./bend-it.ts')),
  bringItIntoFocus: ready('bring-it-into-focus', 'Bring it into focus', 3, () => import('./bring-it-into-focus.ts')),
  quietSpot: ready('quiet-spot', 'Quiet spot', 3, () => import('./quiet-spot.ts')),
  brightIsNotEnough: ready('bright-is-not-enough', 'Bright is not enough', 3, () => import('./bright-is-not-enough.ts')),
  terminal: ready('terminal', 'Terminal', 3, () => import('./terminal.ts')),
  readTheValley: ready('read-the-valley', 'Read the valley', 3, () => import('./read-the-valley.ts')),
  areaUnderTheHit: ready('area-under-the-hit', 'Area under the hit', 3, () => import('./area-under-the-hit.ts')),
  sliceTheRod: ready('slice-the-rod', 'Slice the rod', 3, () => import('./slice-the-rod.ts')),
  offCenterHit: ready('off-center-hit', 'Off-center hit', 3, () => import('./off-center-hit.ts')),
  swingAnything: ready('swing-anything', 'Swing anything', 3, () => import('./swing-anything.ts')),
  wrapTheCharge: ready('wrap-the-charge', 'Wrap the charge', 3, () => import('./wrap-the-charge.ts')),
  downhill: ready('downhill', 'Downhill', 3, () => import('./downhill.ts')),
  slideItIn: ready('slide-it-in', 'Slide it in', 3, () => import('./slide-it-in.ts')),
  timeIt: ready('time-it', 'Time it', 3, () => import('./time-it.ts')),
  bendTheWire: ready('bend-the-wire', 'Bend the wire', 3, () => import('./bend-the-wire.ts')),
  slowFall: ready('slow-fall', 'Slow fall', 3, () => import('./slow-fall.ts')),
  dontTripIt: ready('dont-trip-it', 'Don’t trip it', 3, () => import('./dont-trip-it.ts')),
  floatTheWire: ready('float-the-wire', 'Float the wire', 3, () => import('./float-the-wire.ts')),
  pullForLight: ready('pull-for-light', 'Pull for light', 3, () => import('./pull-for-light.ts')),
  bendTheBeam: ready('bend-the-beam', 'Bend the beam', 3, () => import('./bend-the-beam.ts')),
  stripesOfLight: ready('stripes-of-light', 'Stripes of light', 3, () => import('./stripes-of-light.ts')),
  insideTheBall: ready('inside-the-ball', 'Inside the ball', 3, () => import('./inside-the-ball.ts')),
  slowToStart: ready('slow-to-start', 'Slow to start', 3, () => import('./slow-to-start.ts')),
  coastToAStop: ready('coast-to-a-stop', 'Coast to a stop', 3, () => import('./coast-to-a-stop.ts')),
  smoothRide: ready('smooth-ride', 'Smooth ride', 3, () => import('./smooth-ride.ts')),
  notInTheMiddle: ready('not-in-the-middle', 'Not in the middle', 3, () => import('./not-in-the-middle.ts')),
  intoOrbit: ready('into-orbit', 'Into orbit', 3, () => import('./into-orbit.ts')),
} satisfies Record<string, PlayableEntry>;
