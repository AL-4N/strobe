import { planned } from '../levels/catalogue.ts';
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
      levels: [planned('Around the loop', 'Steer a piston around a PV cycle and get work out.')],
    },
    {
      number: 10,
      name: 'Electric fields',
      official: 'Electric Force, Field, and Potential',
      weight: [15, 18],
      paper: 'cobalt',
      toy: 'charges',
      levels: [planned('Thread the field', 'Place charges to steer a particle through a gap.')],
    },
    {
      number: 11,
      name: 'Circuits',
      official: 'Electric Circuits',
      weight: [15, 18],
      paper: 'mustard',
      toy: 'bulb',
      levels: [planned('Three equal lamps', 'Wire three lamps so they glow the same.')],
    },
    {
      number: 12,
      name: 'Magnetism',
      official: 'Magnetism and Electromagnetism',
      weight: [12, 15],
      paper: 'lilac',
      toy: 'magnet',
      levels: [planned('Bend it', 'Set a magnetic field to curve a beam onto a target.')],
    },
    {
      number: 13,
      name: 'Optics',
      official: 'Geometric Optics',
      weight: [12, 15],
      paper: 'aqua',
      toy: 'lens',
      levels: [planned('Bring it into focus', 'Move a lens until the image lands on the screen.')],
    },
    {
      number: 14,
      name: 'Waves',
      official: 'Waves, Sound, and Physical Optics',
      weight: [12, 15],
      paper: 'sea',
      toy: 'wave',
      levels: [planned('Quiet spot', 'Move two speakers to make a silent seat.')],
    },
    {
      number: 15,
      name: 'Modern',
      official: 'Modern Physics',
      weight: [12, 15],
      paper: 'teal',
      toy: 'atom',
      levels: [planned('Bright is not enough', 'Free electrons by changing color, not brightness.')],
    },
  ],
};
