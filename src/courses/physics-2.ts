import { levels } from '../levels/catalogue.ts';
import type { Course } from './types.ts';

// Units and weights: https://apcentral.collegeboard.org/courses/ap-physics-2
export const physics2: Course = {
  id: 'physics-2',
  name: 'Physics 2',
  official: 'AP Physics 2: Algebra-Based',
  units: [
    {
      number: 9,
      name: 'Heat',
      official: 'Thermodynamics',
      weight: [15, 18],
      paper: 'tomato',
      toy: 'piston',
      levels: [levels.aroundTheLoop],
    },
    {
      number: 10,
      name: 'Electric fields',
      official: 'Electric Force, Field, and Potential',
      weight: [15, 18],
      paper: 'cobalt',
      toy: 'charges',
      levels: [levels.threadTheField],
    },
    {
      number: 11,
      name: 'Circuits',
      official: 'Electric Circuits',
      weight: [15, 18],
      paper: 'mustard',
      toy: 'bulb',
      levels: [levels.threeEqualLamps, levels.dontTripIt],
    },
    {
      number: 12,
      name: 'Magnetism',
      official: 'Magnetism and Electromagnetism',
      weight: [12, 15],
      paper: 'lilac',
      toy: 'magnet',
      levels: [levels.bendIt, levels.floatTheWire, levels.pullForLight],
    },
    {
      number: 13,
      name: 'Optics',
      official: 'Geometric Optics',
      weight: [12, 15],
      paper: 'aqua',
      toy: 'lens',
      levels: [levels.bringItIntoFocus, levels.bendTheBeam],
    },
    {
      number: 14,
      name: 'Waves',
      official: 'Waves, Sound, and Physical Optics',
      weight: [12, 15],
      paper: 'sea',
      toy: 'wave',
      levels: [levels.quietSpot, levels.stripesOfLight],
    },
    {
      number: 15,
      name: 'Modern',
      official: 'Modern Physics',
      weight: [12, 15],
      paper: 'teal',
      toy: 'atom',
      levels: [levels.brightIsNotEnough],
    },
  ],
};
