import { levels } from '../levels/catalogue.ts';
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
        levels.meetInTheMiddle,
        levels.traceTheGraph,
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
        levels.justBeforeItSlips,
        levels.unevenPulley,
        levels.bankedTurn,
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
        levels.springIntoIt,
        levels.sameHillLessTime,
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
        levels.deadStop,
        levels.softLanding,
        levels.stickOrBounce,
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
        levels.balancingAct,
        levels.whereToPush,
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
        levels.hoopAgainstDisk,
        levels.armsIn,
        levels.intoOrbit,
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
        levels.keepTheBeat,
        levels.twoSprings,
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
        levels.barelyFloating,
        levels.whichHoleWins,
        levels.pinchTheHose,
      ],
    },
  ],
};
