import { levels, planned } from '../levels/catalogue.ts';
import type { Course } from './types.ts';

// Units and weights: https://apcentral.collegeboard.org/courses/ap-physics-1
export const physics1: Course = {
  id: 'physics-1',
  name: 'Physics 1',
  official: 'AP Physics 1: Algebra-Based',
  units: [
    {
      number: 1,
      name: 'Kinematics',
      official: 'Kinematics',
      weight: [10, 15],
      paper: 'pink',
      toy: 'arc',
      levels: [
        levels.twoWaysThere,
        planned('Meet in the middle', 'Two carts, two speeds. Place the start line so they meet at the flag.'),
        planned('Trace the graph', 'Drag a cart so its motion matches a position-time graph.'),
      ],
    },
    {
      number: 2,
      name: 'Forces',
      official: 'Force and Translational Dynamics',
      weight: [18, 23],
      paper: 'mustard',
      toy: 'ramp',
      levels: [
        planned('Just before it slips', 'Tilt a ramp to the last angle static friction can hold.'),
        planned('Uneven pulley', 'Load an Atwood machine so it lands on a beat.'),
        planned('Banked turn', 'Set the bank so a car rounds the corner on ice.'),
      ],
    },
    {
      number: 3,
      name: 'Energy',
      official: 'Work, Energy, and Power',
      weight: [18, 23],
      paper: 'sea',
      toy: 'loop',
      levels: [
        levels.allTheWayAround,
        planned('Spring into it', 'Compress a spring so a puck stops exactly at the ledge.'),
        planned('Same hill, less time', 'Two motors do equal work. Make one twice as powerful.'),
      ],
    },
    {
      number: 4,
      name: 'Momentum',
      official: 'Linear Momentum',
      weight: [10, 15],
      paper: 'tomato',
      toy: 'cradle',
      levels: [
        planned('Dead stop', 'Pick a mass so the incoming cart stops when it hits.'),
        planned('Soft landing', 'Catch an egg by stretching out the stopping time.'),
        planned('Stick or bounce', 'Knock a block over with the impulse from a bounce.'),
      ],
    },
    {
      number: 5,
      name: 'Torque',
      official: 'Torque and Rotational Dynamics',
      weight: [10, 15],
      paper: 'lilac',
      toy: 'balance',
      levels: [
        planned('Balancing act', 'Hang a mobile that stays level.'),
        planned('Where to push', 'Open a heavy door with the smallest force.'),
      ],
    },
    {
      number: 6,
      name: 'Rotation',
      official: 'Energy and Momentum of Rotating Systems',
      weight: [5, 8],
      paper: 'cobalt',
      toy: 'top',
      levels: [
        planned('Hoop against disk', 'Race shapes down a ramp and call the winner.'),
        planned('Arms in', 'Pull masses inward to hit a spin rate.'),
      ],
    },
    {
      number: 7,
      name: 'Oscillations',
      official: 'Oscillations',
      weight: [5, 8],
      paper: 'aqua',
      toy: 'spring',
      levels: [
        planned('Keep the beat', 'Cut a pendulum to match a metronome.'),
        planned('Two springs', 'Swap masses and springs without changing the period.'),
      ],
    },
    {
      number: 8,
      name: 'Fluids',
      official: 'Fluids',
      weight: [10, 15],
      paper: 'teal',
      toy: 'boat',
      levels: [
        planned('Barely floating', 'Load a boat to the last gram before it sinks.'),
        planned('Which hole wins', 'Drill a tank so the jet reaches the bucket.'),
        planned('Pinch the hose', 'Narrow a pipe to lift water up a side tube.'),
      ],
    },
  ],
};
