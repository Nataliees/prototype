export type Point = [number, number, number]; // relative x, y, mass
export const defaults = [60, 25, 15];
export const desktop = {
  hero: [
    [0.56, 0.27],
    [0.847, 0.59],
    [0.524, 0.75],
  ],
  map: [
    [0.13, 0.3],
    [0.55, 0.24],
    [0.252, 0.56],
    [0.685, 0.56],
    [0.45, 0.82],
  ],
};
export const compact = {
  hero: [
    [0.2, 0.585],
    [0.69, 0.68],
    [0.32, 0.78],
  ],
  map: [
    [0.13, 0.3],
    [0.41, 0.435],
    [0.09, 0.58],
    [0.44, 0.72],
    [0.19, 0.87],
  ],
};
export const links = [
  [0, 1],
  [1, 2],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 4],
];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// Work in hundredths and assign the rounding remainder to the final criterion.
// Keep the ratio fixed through a drag, even when one value rounds to zero.
export function weigh(base: number[], index: number, value: number) {
  const a = (index + 1) % 3,
    b = (index + 2) % 3;
  const sum = base[a] + base[b],
    next = [...base];
  next[index] = value;
  next[a] = Math.round((100 - value) * (sum ? base[a] / sum : 0.5));
  next[b] = 100 - value - next[a];
  return next;
}

export const landscape = {
  hero: [
    [0.58, 0.24],
    [0.79, 0.5],
    [0.54, 0.71],
  ],
  map: [
    [0.09, 0.33],
    [0.54, 0.32],
    [0.18, 0.58],
    [0.61, 0.58],
    [0.38, 0.86],
  ],
};
