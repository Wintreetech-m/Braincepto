import { expect, it } from "vitest";
import {
  area,
  areaSplit,
  centroid,
  grid,
  pipeLayout,
  pipeWater,
  random,
  type Point,
} from "../../frontend/src/games/geometry";
it("computes actual polygon area, centroid and line area split", () => {
  const square: Point[] = [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ];
  expect(area(square)).toBe(10000);
  expect(centroid(square)).toEqual([50, 50]);
  expect(areaSplit(square, [25, 0], [25, 100])).toBe(0.25);
  expect(areaSplit(square, [50, 50], [50, 50])).toBeNull();
});
it.each([3, 5, 7])("generates solvable %i by %i pipe boards", (n) => {
  for (const seed of grid(100)) {
    const layout = pipeLayout(n, random(seed)),
      { wet, masks } = pipeWater(
        n,
        layout.shape,
        grid(n * n).map(() => 0),
      );
    expect(wet.has(layout.end)).toBe(true);
    expect(masks[layout.end] & layout.exit).toBe(layout.exit);
  }
});
