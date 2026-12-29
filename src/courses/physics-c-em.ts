import { planned } from '../levels/catalogue.ts';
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
      levels: [planned('Wrap the charge', 'Pick the surface that makes the flux easy.')],
    },
    {
      number: 9,
      name: 'Potential',
      official: 'Electric Potential',
      weight: [10, 20],
      paper: 'aqua',
      toy: 'hill',
      levels: [planned('Downhill', 'Roll a charge across a landscape of voltage.')],
    },
    {
      number: 10,
      name: 'Capacitors',
      official: 'Conductors and Capacitors',
      weight: [10, 15],
      paper: 'mustard',
      toy: 'plates',
      levels: [planned('Slide it in', 'Insert a dielectric and predict which way it pulls.')],
    },
    {
      number: 11,
      name: 'Circuits',
      official: 'Electric Circuits',
      weight: [15, 25],
      paper: 'tomato',
      toy: 'bulb',
      levels: [planned('Time it', 'Tune an RC circuit to flash on cue.')],
    },
    {
      number: 12,
      name: 'Magnetic fields',
      official: 'Magnetic Fields and Electromagnetism',
      weight: [10, 20],
      paper: 'lilac',
      toy: 'magnet',
      levels: [planned('Bend the wire', 'Shape a current to cancel a field.')],
    },
    {
      number: 13,
      name: 'Induction',
      official: 'Electromagnetic Induction',
      weight: [10, 20],
      paper: 'sea',
      toy: 'coil',
      levels: [planned('Slow fall', 'Drop a magnet down a pipe and set its speed.')],
    },
  ],
};
