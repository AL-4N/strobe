import { levels } from '../levels/catalogue.ts';
import type { Course } from './types.ts';

// Units and weights:
// https://apcentral.collegeboard.org/courses/ap-physics-c-electricity-and-magnetism
export const physicsCEM: Course = {
  id: 'physics-c-em',
  name: 'Physics C: E&M',
  official: 'AP Physics C: Electricity and Magnetism',
  units: [
    {
      number: 8,
      name: 'Charge',
      official: 'Electric Charges, Fields, and Gauss’s Law',
      weight: [15, 25],
      paper: 'cobalt',
      toy: 'charges',
      levels: [levels.wrapTheCharge, levels.insideTheBall],
    },
    {
      number: 9,
      name: 'Potential',
      official: 'Electric Potential',
      weight: [10, 20],
      paper: 'aqua',
      toy: 'hill',
      levels: [levels.downhill],
    },
    {
      number: 10,
      name: 'Capacitors',
      official: 'Conductors and Capacitors',
      weight: [10, 15],
      paper: 'mustard',
      toy: 'plates',
      levels: [levels.slideItIn],
    },
    {
      number: 11,
      name: 'Circuits',
      official: 'Electric Circuits',
      weight: [15, 25],
      paper: 'tomato',
      toy: 'bulb',
      levels: [levels.timeIt],
    },
    {
      number: 12,
      name: 'Magnetic fields',
      official: 'Magnetic Fields and Electromagnetism',
      weight: [10, 20],
      paper: 'lilac',
      toy: 'magnet',
      levels: [levels.bendTheWire],
    },
    {
      number: 13,
      name: 'Induction',
      official: 'Electromagnetic Induction',
      weight: [10, 20],
      paper: 'sea',
      toy: 'coil',
      levels: [levels.slowFall, levels.coastToAStop, levels.slowToStart],
    },
  ],
};
