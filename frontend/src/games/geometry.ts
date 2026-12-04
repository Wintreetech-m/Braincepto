export type Point = [number, number];
export function random(seed: number) {
  let value = seed | 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) | 0;
    return (value >>> 0) / 4294967296;
  };
}
export function shuffled<T>(source: T[], rng: () => number): T[] {
  const a = [...source];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const grid = (n: number) => Array.from({ length: n }, (_, i) => i);
const cross = ([x, y]: Point, [u, v]: Point) => x * v - y * u;
export function area(points: Point[]) {
  return Math.abs(
    points.reduce(
      (sum, p, i) => sum + cross(p, points[(i + 1) % points.length]),
      0,
    ) / 2,
  );
}
export function centroid(points: Point[]): Point {
  let x = 0,
    y = 0,
    total = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length],
      k = cross(p, q);
    x += (p[0] + q[0]) * k;
    y += (p[1] + q[1]) * k;
    total += k;
  });
  return [x / (3 * total), y / (3 * total)];
}
export function areaSplit(points: Point[], a: Point, b: Point) {
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2) return null;
  const side = (p: Point) =>
    cross([b[0] - a[0], b[1] - a[1]], [p[0] - a[0], p[1] - a[1]]);
  const clipped: Point[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length],
      u = side(p),
      v = side(q);
    if (u >= 0) clipped.push(p);
    if (u < 0 !== v < 0) {
      const t = u / (u - v);
      clipped.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  });
  return area(clipped) / area(points);
}
export function pipeLayout(n: number, rng: () => number) {
  // Serpentine solution with a randomized exit row. Masks are N,E,S,W.
  const endRow = 1 + Math.floor(rng() * (n - 1));
  const path = grid(n * (endRow + 1)).map((i) => {
    const row = Math.floor(i / n),
      col = i % n;
    return row * n + (row % 2 ? n - 1 - col : col);
  });
  const direction = (from: number, to: number) =>
    to === from + n ? 4 : to === from - n ? 1 : to > from ? 2 : 8;
  const shape = grid(n * n).map((i) => {
    const index = path.indexOf(i);
    if (index < 0) return [3, 5, 7][Math.floor(rng() * 3)];
    const back = index === 0 ? 8 : direction(i, path[index - 1]);
    const forward =
      index === path.length - 1
        ? endRow % 2
          ? 8
          : 2
        : direction(i, path[index + 1]);
    return back | forward;
  });
  return {
    start: 0,
    end: path[path.length - 1],
    exit: endRow % 2 ? 8 : 2,
    shape,
  };
}
export function pipeWater(n: number, shape: number[], rotations: number[]) {
  const masks = shape.map((v, i) => {
    const r = rotations[i] % 4;
    return ((v << r) | (v >> (4 - r))) & 15;
  });
  const wet = new Set<number>();
  if (!(masks[0] & 8)) return { wet, masks };
  const queue = [0];
  wet.add(0);
  for (const i of queue) {
    const links = [
      [1, i - n, i >= n],
      [2, i + 1, i % n < n - 1],
      [4, i + n, i + n < n * n],
      [8, i - 1, i % n > 0],
    ] as const;
    links.forEach(([bit, j, inside]) => {
      const opposite = ((bit << 2) | (bit >> 2)) & 15;
      if (inside && masks[i] & bit && masks[j] & opposite && !wet.has(j)) {
        wet.add(j);
        queue.push(j);
      }
    });
  }
  return { wet, masks };
}
