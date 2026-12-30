/** Everything an arrow can stand for, with the words shown when a player taps its label. */
export const kinds = {
  gravity: { label: 'mg', color: 'ink', say: 'Gravity. It pulls toward the center of the planet, which from the ground is straight down, whatever else is going on.' },
  normal: { label: 'F_N', color: 'ink', say: 'The normal force: the surface pushing back, always square to the surface.' },
  friction: { label: 'f', color: 'ink', say: 'Friction. It runs along the surface and fights the sliding.' },
  tension: { label: 'T', color: 'ink', say: 'Tension. A rope can only pull, and it pulls along its own length.' },
  spring: { label: 'kx', color: 'ink', say: 'The spring force. It grows with the stretch or squeeze, and points back toward the relaxed length.' },
  push: { label: 'F', color: 'ink', say: 'A push or pull from outside.' },
  buoyancy: { label: 'F_B', color: 'ink', say: 'Buoyancy: the weight of the fluid that got pushed out of the way.' },
  pressure: { label: 'PA', color: 'ink', say: 'Pressure pushing on an area. It acts square to every surface it touches.' },
  drag: { label: 'bv', color: 'ink', say: 'Drag. It points against the motion and grows with speed.' },
  electric: { label: 'qE', color: 'ink', say: 'The electric force. It runs along the field for a positive charge and against it for a negative one.' },
  magnetic: { label: 'qvB', color: 'ink', say: 'The magnetic force. It is always square to the velocity, so it steers without speeding anything up.' },
  wire: { label: 'BIL', color: 'ink', say: 'The push of a magnetic field on a wire with current in it. It is square to both the wire and the field.' },
  induced: { label: 'F_mag', color: 'ink', say: 'The push from currents that the motion itself started. It always fights the motion.' },
  voltage: { label: 'V', color: 'ink', say: 'Voltage, not a force. The arrow points to the higher side, and it is longer where more of the battery’s voltage is.' },
  velocity: { label: 'v', color: 'blue', say: 'Velocity, not a force. It shows which way and how fast the object is moving right now.' },
  momentum: { label: 'p', color: 'blue', say: 'Momentum: mass times velocity. It points the way the object moves.' },
  net: { label: 'F_net', color: 'red', say: 'The net force: every force added together. The acceleration points this way.' },
  acceleration: { label: 'a', color: 'red', say: 'Acceleration: how the velocity is changing. It points the same way as the net force.' },
  field: { label: 'E', color: 'blue', say: 'The field: the push each unit of charge would feel at that spot.' },
  current: { label: 'I', color: 'blue', say: 'Current: how much charge goes past each second. It counts positive charge, so electrons really drift the other way.' },
  length: { label: 'd', color: 'blue', say: 'A distance, not a force.' },
  ray: { label: '', color: 'red', say: 'A ray of light.' },
} as const satisfies Record<string, { label: string; color: 'ink' | 'blue' | 'red'; say: string }>;

export type Kind = keyof typeof kinds;

/** One arrow. `by` is its length and direction in the scene, in metres on screen. */
export interface Force {
  kind: Kind;
  x: number;
  y: number;
  by: [number, number];
  /** Replaces the kind's usual symbol. An underscore starts a subscript: "F_N". */
  label?: string;
}

export const arrow = (kind: Kind, x: number, y: number, dx: number, dy: number, label?: string): Force => ({
  kind,
  x,
  y,
  by: [dx, dy],
  ...(label === undefined ? {} : { label }),
});

/** Arrows shorter than this are left out. */
export const SHORTEST = 0.03;
