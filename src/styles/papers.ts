/**
 * Every unit is shot on its own roll of colored backdrop paper. The same topic
 * keeps the same paper across courses, so Kinematics is pink in Physics 1 and C.
 */
export const papers = {
  pink: { color: '#f2a3b3', ink: 'dark' },
  mustard: { color: '#ebb63a', ink: 'dark' },
  sea: { color: '#4fb096', ink: 'dark' },
  tomato: { color: '#f0654a', ink: 'dark' },
  lilac: { color: '#b7a0e6', ink: 'dark' },
  cobalt: { color: '#3c5fd8', ink: 'light' },
  aqua: { color: '#93d3dc', ink: 'dark' },
  teal: { color: '#14606a', ink: 'light' },
} as const satisfies Record<string, { color: string; ink: 'dark' | 'light' }>;

export type Paper = keyof typeof papers;
