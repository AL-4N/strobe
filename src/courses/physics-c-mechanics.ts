import { levels } from '../levels/catalogue.ts';
import type { Course } from './types.ts';

// Units and weights: https://apcentral.collegeboard.org/courses/ap-physics-c-mechanics
// Levels are shared with Physics 1. Each one carries a calculus version of its note.
export const physicsCMechanics: Course = {
  id: 'physics-c-mechanics',
  name: 'Physics C: Mechanics',
  official: 'AP Physics C: Mechanics',
  units: [
    {
      number: 1,
      name: 'Kinematics',
      official: 'Kinematics',
      weight: [10, 15],
      paper: 'pink',
      toy: 'arc',
      levels: [levels.twoWaysThere, levels.smoothRide],
    },
    {
      number: 2,
      name: 'Forces',
      official: 'Force and Translational Dynamics',
      weight: [20, 25],
      paper: 'mustard',
      toy: 'ramp',
      levels: [levels.terminal],
    },
    {
      number: 3,
      name: 'Energy',
      official: 'Work, Energy, and Power',
      weight: [15, 25],
      paper: 'sea',
      toy: 'loop',
      levels: [levels.allTheWayAround, levels.readTheValley],
    },
    {
      number: 4,
      name: 'Momentum',
      official: 'Linear Momentum',
      weight: [10, 20],
      paper: 'tomato',
      toy: 'cradle',
      levels: [levels.areaUnderTheHit, levels.notInTheMiddle],
    },
    {
      number: 5,
      name: 'Torque',
      official: 'Torque and Rotational Dynamics',
      weight: [10, 15],
      paper: 'lilac',
      toy: 'balance',
      levels: [levels.sliceTheRod],
    },
    {
      number: 6,
      name: 'Rotation',
      official: 'Energy and Momentum of Rotating Systems',
      weight: [10, 15],
      paper: 'cobalt',
      toy: 'top',
      levels: [levels.offCenterHit, levels.intoOrbit],
    },
    {
      number: 7,
      name: 'Oscillations',
      official: 'Oscillations',
      weight: [10, 15],
      paper: 'aqua',
      toy: 'spring',
      levels: [levels.swingAnything],
    },
  ],
};
