/** Gravitational field strength near Earth's surface, in N/kg (or m/s²). */
export const G = 9.8;

export const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const deg = (radians: number) => (radians * 180) / Math.PI;
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
