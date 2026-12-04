import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { Game } from "@percepto/shared";
import {
  areaSplit,
  centroid,
  grid,
  pipeLayout,
  pipeWater,
  random,
  shuffled,
  type Point,
} from "./geometry";
const marks = ["✦", "◈", "●", "✳", "▲", "⬡", "✕", "✶", "■", "☰", "◇", "◆"];
export type BoardState = {
  picks: number[];
  tiles: number[];
  matched: number[];
  phase: number;
  moves: number;
  value: number;
  point: Point | null;
  text: string;
  elapsed: number;
  round: number;
  result: string;
};
const initial: BoardState = {
  picks: [],
  tiles: [],
  matched: [],
  phase: 0,
  moves: 0,
  value: 42,
  point: null,
  text: "",
  elapsed: 0,
  round: 0,
  result: "",
};
export function Board({
  game,
  seed,
  level,
  active,
  snapshot,
  onState,
  onDone,
}: {
  game: Game;
  seed: number;
  level: number;
  active: boolean;
  snapshot?: BoardState;
  onState: (s: BoardState) => void;
  onDone: (score: number) => void;
}) {
  const [state, set] = useState(snapshot ?? initial);
  const [pattern, setPattern] = useState(false);
  const held = useRef(0);
  const swipe = useRef<Point | null>(null);
  const update = (patch: Partial<BoardState>) =>
    set((s) => ({ ...s, ...patch }));
  useEffect(() => {
    onState(state);
  }, [state, onState]);
  useEffect(() => {
    if (!active) {
      held.current = 0;
      return;
    }
    const timer = window.setInterval(() => {
      set((s) => ({
        ...s,
        elapsed: s.elapsed + 50,
        value:
          held.current && game.index === 5
            ? Math.min(100, s.value + 0.8)
            : s.value,
      }));
      if (held.current && game.index === 5) held.current = performance.now();
    }, 50);
    return () => clearInterval(timer);
  }, [active, game.index]);
  const model = useMemo(() => {
    const r = random(seed + state.round * 101);
    const integer = (n: number) => Math.floor(r() * n);
    const n = game.index === 0 ? 3 + level * 2 : 3 + level;
    const polygon: Point[] = grid(5 + level * 2).map((i) => {
      const a = (i * 2 * Math.PI) / (5 + level * 2),
        radius = 31 + r() * 13;
      return [50 + radius * Math.cos(a), 50 + radius * Math.sin(a)];
    });
    const cards = shuffled(
      grid(4 + level * 4).flatMap((i) => [i, i]),
      r,
    );
    const order = shuffled(grid(n * n), r);
    if (order.every((v, i) => v === i))
      [order[0], order[1]] = [order[1], order[0]];
    const clue = integer(5),
      changed = integer(n * n),
      count = 8 + integer(8) + 8 * level;
    const symbols = grid(16 + level * 12).map(() => integer(5));
    const sequence = grid(3 + level + state.round).map(() => integer(6));
    const route = grid(n + level).map((_, i) =>
      i < n ? i : n - 1 + (i - n + 1) * n,
    );
    const flashes = order.slice(0, 2 + level);
    const number = 132 + integer(400),
      odd = integer(n * n);
    const pieces = grid(4 + level).map((i) => (i * 17 + integer(5)) % 90);
    const pair = shuffled(grid(pieces.length), r).slice(0, 2);
    pieces[pair[1]] = pieces[pair[0]];
    const first = 2 + integer(7),
      step = 2 + integer(4) + level;
    const fit = {
      x: 22 + integer(42),
      y: 22 + integer(40),
      size: 13 + integer(15),
    };
    const points: Point[] = grid(count).map(() => [7 + r() * 86, 7 + r() * 86]);
    const pipes = pipeLayout(n, r);
    const rotations = grid(n * n).map(() => integer(4));
    const flow = pipeWater(n, pipes.shape, rotations);
    if (flow.wet.has(pipes.end) && flow.masks[pipes.end] & pipes.exit)
      rotations[0] = (rotations[0] + 1) % 4;
    return {
      n,
      polygon,
      cards,
      order,
      clue,
      changed,
      count,
      symbols,
      sequence,
      route,
      flashes,
      number,
      odd,
      pieces,
      pair,
      first,
      step,
      fit,
      points,
      pipes,
      rotations,
      choices: shuffled([0, 1, 2, 3], r),
    };
  }, [game.index, level, seed, state.round]);
  const { n } = model;
  const complete = (accuracy: number, message: string) => {
    const score = Math.max(
      0,
      Math.round(
        accuracy * (1000 + level * 200) - state.moves * 2 - state.elapsed / 250,
      ),
    );
    update({ result: message });
    onDone(score);
  };
  const choose = (correct: boolean) =>
    complete(correct ? 1 : 0, correct ? "Correct!" : "Give it another try.");
  const pick = (i: number) =>
    update({ picks: [...state.picks, i], moves: state.moves + 1 });
  const tiles = (
    items: ReactNode[],
    cols = n,
    label = "Tile",
    click?: (i: number) => void,
    style?: (i: number) => CSSProperties,
    selected = state.picks,
  ) => (
    <div
      className="board-grid"
      style={{ gridTemplateColumns: "repeat(" + cols + ", minmax(0, 1fr))" }}
    >
      {items.map((item, i) => (
        <button
          type="button"
          key={i}
          className={selected.includes(i) ? "tile selected" : "tile"}
          disabled={!active || !click}
          aria-label={label + " " + (i + 1)}
          onClick={() => click?.(i)}
          style={style?.(i)}
        >
          {item}
        </button>
      ))}
    </div>
  );
  const num = (label: string, answer: number, estimate = false) => (
    <form
      className="board-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!active) return;
        const value = Number(state.text);
        complete(
          estimate
            ? Math.max(0, 1 - Math.abs(value - answer) / Math.max(answer, 1))
            : Number(value === answer),
          "Your answer: " + value + " · Actual count: " + answer,
        );
      }}
    >
      <label>
        {label}
        <input
          type="number"
          min="0"
          max="200"
          required
          value={state.text}
          onChange={(e) => update({ text: e.target.value })}
        />
      </label>
      <button className="primary" disabled={!active}>
        Check answer
      </button>
    </form>
  );
  const showThen = (duration: number) => state.elapsed < duration;
  const moveTile = (
    values: number[],
    i: number,
    win: (a: number[]) => boolean,
  ) => {
    const first = state.picks[0];
    if (first === undefined) {
      update({ picks: [i] });
      return;
    }
    const next = [...values];
    [next[first], next[i]] = [next[i], next[first]];
    update({ tiles: next, picks: [], moves: state.moves + 1 });
    if (win(next)) complete(1, "Arrangement restored.");
  };
  const sorted = (a: number[]) => a.every((v, i) => i === 0 || v > a[i - 1]);
  function handleMemory(i: number) {
    if (
      state.matched.includes(i) ||
      state.picks.includes(i) ||
      state.picks.length === 2
    )
      return;
    const [last] = state.picks;
    if (state.picks.length !== 1) {
      update({ picks: [i] });
      return;
    }
    const match = model.cards[last] === model.cards[i];
    const matched = match ? [...state.matched, last, i] : state.matched;
    update({
      matched,
      picks: match ? [] : [last, i],
      moves: state.moves + 1,
      value: state.elapsed,
    });
    if (matched.length === model.cards.length)
      complete(1, "All pairs matched.");
  }
  useEffect(() => {
    if (
      game.index !== 2 ||
      state.picks.length !== 2 ||
      state.elapsed - state.value < 700
    )
      return;
    set((current) => ({ ...current, picks: [] }));
  }, [game.index, state.picks.length, state.elapsed, state.value]);
  const pointAt = (e: PointerEvent<SVGSVGElement>): Point => {
    const bounds = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - bounds.x) * 100) / bounds.width,
      ((e.clientY - bounds.y) * 100) / bounds.height,
    ];
  };
  const polygon = (
    <polygon
      points={model.polygon.map((p) => p.join(",")).join(" ")}
      fill="#7957e9"
      stroke="#c4b5fd"
      strokeWidth="1"
    />
  );
  const puzzle = () => {
    switch (game.index) {
      case 0: {
        const { shape, end, exit } = model.pipes,
          rotations = state.tiles.length ? state.tiles : model.rotations;
        const { wet, masks } = pipeWater(n, shape, rotations);
        return (
          <>
            <p>
              Connect inlet {1} to drain {end + 1}. Tap a tile to rotate it.
            </p>
            {tiles(
              masks.map((mask, i) => (
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <path
                    d={["M20 20V0", "M20 20H40", "M20 20V40", "M20 20H0"]
                      .filter((_, k) => mask & (1 << k))
                      .join(" ")}
                    stroke={wet.has(i) ? "#22d3ee" : "#a99acb"}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  {(i === 0 || i === end) && (
                    <circle cx="20" cy="20" r="5" fill="#fbbf24" />
                  )}
                </svg>
              )),
              n,
              "Rotate pipe",
              (i) => {
                const next = [...rotations];
                next[i]++;
                update({ tiles: next, moves: state.moves + 1 });
                const flow = pipeWater(n, shape, next);
                if (flow.wet.has(end) && flow.masks[end] & exit)
                  complete(1, "Water reached the drain.");
              },
            )}
          </>
        );
      }
      case 1: {
        const target = 3 + level * 2 + (model.odd % 3);
        return (
          <>
            <p>Estimate {target} seconds.</p>
            <button
              className="primary"
              disabled={!active}
              onClick={() => {
                if (!state.phase) {
                  update({ phase: 1, value: state.elapsed });
                  return;
                }
                const seconds = (state.elapsed - state.value) / 1000;
                complete(
                  Math.max(0, 1 - Math.abs(seconds - target) / target),
                  seconds.toFixed(2) +
                    " seconds · Target " +
                    target +
                    " seconds",
                );
              }}
            >
              {state.phase ? "Stop" : "Begin estimate"}
            </button>
          </>
        );
      }
      case 2:
        return (
          <>
            <p>Flip two tiles. Matched symbols stay visible.</p>
            {tiles(
              model.cards.map((v, i) =>
                state.matched.includes(i) || state.picks.includes(i)
                  ? marks[v]
                  : "·",
              ),
              4,
              "Memory tile",
              handleMemory,
              undefined,
              [...state.matched, ...state.picks],
            )}
          </>
        );
      case 3:
        return (
          <>
            <p>Tap the center of the shape.</p>
            <svg
              className="shape-board"
              viewBox="0 0 100 100"
              onPointerDown={(e) => {
                if (!active) return;
                const p = pointAt(e),
                  c = centroid(model.polygon);
                update({ point: p, tiles: c });
                complete(
                  Math.max(0, 1 - Math.hypot(p[0] - c[0], p[1] - c[1]) / 48),
                  "Your marker is gold. The centroid is cyan.",
                );
              }}
            >
              {polygon}
              {state.point && (
                <circle
                  cx={state.point[0]}
                  cy={state.point[1]}
                  r="2"
                  fill="#fbbf24"
                />
              )}
              {state.tiles.length === 2 && (
                <circle
                  cx={state.tiles[0]}
                  cy={state.tiles[1]}
                  r="2"
                  fill="#22d3ee"
                />
              )}
            </svg>
          </>
        );
      case 4: {
        const order = state.tiles.length ? state.tiles : model.order;
        return (
          <>
            <p>Swap two numbers to sort the board from left to right.</p>
            {tiles(
              order.map((i) => i + 1),
              n,
              "Number tile",
              (i) => moveTile(order, i, sorted),
            )}
          </>
        );
      }
      case 5: {
        const target = 35 + (model.odd % 35);
        return (
          <>
            <p>Hold Pour until the vessel looks {target}% full.</p>
            <svg className="vessel" viewBox="0 0 100 100">
              <clipPath id="vessel">
                <path d="M20 10H80L71 93H29Z" />
              </clipPath>
              <rect
                x="20"
                y={93 - (state.phase ? state.value : 0) * 0.83}
                width="60"
                height="83"
                fill="#22d3ee"
                opacity=".76"
                clipPath="url(#vessel)"
              />
              <path
                d="M20 10L29 93H71L80 10"
                fill="none"
                stroke="#c4b5fd"
                strokeWidth="3"
              />
            </svg>
            <button
              className="primary"
              disabled={!active}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                held.current = performance.now();
                update({ phase: 1, value: state.phase ? state.value : 0 });
              }}
              onPointerUp={() => {
                held.current = 0;
                complete(
                  Math.max(0, 1 - Math.abs(state.value - target) / 100),
                  "Filled to " + Math.round(state.value) + "%.",
                );
              }}
              onPointerCancel={() => (held.current = 0)}
              onKeyDown={(e) => {
                if (e.key === " " && !e.repeat) {
                  e.preventDefault();
                  held.current = performance.now();
                  update({ phase: 1, value: state.phase ? state.value : 0 });
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " ") {
                  e.preventDefault();
                  held.current = 0;
                  complete(
                    Math.max(0, 1 - Math.abs(state.value - target) / 100),
                    "Filled to " + Math.round(state.value) + "%.",
                  );
                }
              }}
            >
              Hold to pour
            </button>
          </>
        );
      }
      case 6:
        return showThen(2400 - level * 350) ? (
          <>
            <p>Estimate the number of dots.</p>
            <svg className="shape-board" viewBox="0 0 100 100">
              {model.points.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r="2.5"
                  fill={i % 2 ? "#c4b5fd" : "#22d3ee"}
                />
              ))}
            </svg>
          </>
        ) : (
          num("How many dots?", model.count, true)
        );
      case 7: {
        const duration = 3300 - level * 500,
          showing = showThen(duration);
        if (!showing && showThen(duration + 650))
          return <p role="status">The scene is changing…</p>;
        return (
          <>
            <p>
              {showing ? "Remember these symbols." : "Which symbol changed?"}
            </p>
            {tiles(
              grid(n * n).map(
                (i) =>
                  marks[
                    (i + (i === model.changed && !showing ? 1 : 0)) %
                      marks.length
                  ],
              ),
              n,
              "Scene object",
              showing ? undefined : (i) => choose(i === model.changed),
            )}
          </>
        );
      }
      case 8: {
        const current = state.phase;
        const hazards = grid(n - 2).map(
          (_, i) => (i + 1) * n + 1 + ((state.moves + i) % (n - 1)),
        );
        const step = (i: number) => {
          if (
            !active ||
            !grid(n * n).includes(i) ||
            Math.abs((i % n) - (current % n)) +
              Math.abs(Math.floor(i / n) - Math.floor(current / n)) !==
              1
          )
            return;
          if (hazards.includes(i)) {
            update({ phase: 0, moves: state.moves + 1 });
            return;
          }
          update({ phase: i, moves: state.moves + 1 });
          if (i === n * n - 1) complete(1, "You crossed safely.");
        };
        return (
          <div
            tabIndex={0}
            onKeyDown={(e) => {
              if (!e.key.startsWith("Arrow")) return;
              e.preventDefault();
              step(
                current +
                  ({ ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[
                    e.key
                  ] ?? 0),
              );
            }}
            onPointerDown={(e) => {
              swipe.current = [e.clientX, e.clientY];
            }}
            onPointerUp={(e) => {
              if (!swipe.current) return;
              const x = e.clientX - swipe.current[0],
                y = e.clientY - swipe.current[1];
              swipe.current = null;
              if (Math.max(Math.abs(x), Math.abs(y)) > 26)
                step(
                  current +
                    (Math.abs(x) > Math.abs(y)
                      ? Math.sign(x)
                      : n * Math.sign(y)),
                );
            }}
          >
            <p>Move one space per turn. Avoid the moving diamonds.</p>
            {tiles(
              grid(n * n).map((i) =>
                i === current
                  ? "●"
                  : i === n * n - 1
                    ? "◎"
                    : hazards.includes(i)
                      ? "◆"
                      : "·",
              ),
              n,
              "Move to square",
              step,
            )}
          </div>
        );
      }
      case 9: {
        const order = state.tiles.length ? state.tiles : model.order;
        return (
          <>
            <p>Swap circles into size order, smallest first.</p>
            {tiles(
              order.map((i) => (
                <span
                  className="size-dot"
                  style={{
                    width: 12 + i * (level === 2 ? 1.6 : 2.2) + "%",
                    height: 12 + i * (level === 2 ? 1.6 : 2.2) + "%",
                  }}
                />
              )),
              n,
              "Shape",
              (i) => moveTile(order, i, sorted),
            )}
          </>
        );
      }
      case 10: {
        const sequence = model.sequence,
          showing = showThen(3100);
        return (
          <>
            <p>
              {showing
                ? "Remember the sequence."
                : "Enter it in reverse order."}
            </p>
            {showing ? (
              <div className="symbols">
                {sequence.map((i) => marks[i]).join(" ")}
              </div>
            ) : (
              tiles(marks.slice(0, 6), 6, "Sequence symbol", (i) => {
                const next = [...state.picks, i];
                if (i !== sequence[sequence.length - next.length]) {
                  choose(false);
                  return;
                }
                if (next.length === sequence.length) {
                  if (state.round < 1) {
                    update({ picks: [], elapsed: 0, round: state.round + 1 });
                    return;
                  }
                  complete(1, "Both sequences recalled.");
                } else pick(i);
              })
            )}
          </>
        );
      }
      case 11:
        return (
          <>
            <p>Drag a line across the polygon for a 50–50 split.</p>
            <svg
              className="shape-board"
              viewBox="0 0 100 100"
              onPointerDown={(e) => {
                if (active) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  update({ point: pointAt(e) });
                }
              }}
              onPointerUp={(e) => {
                if (!active || !state.point) return;
                const b = pointAt(e),
                  ratio = areaSplit(model.polygon, state.point, b);
                if (ratio === null) return;
                update({ tiles: b });
                complete(
                  1 - 2 * Math.abs(ratio - 0.5),
                  Math.round(ratio * 100) +
                    "% / " +
                    Math.round((1 - ratio) * 100) +
                    "%",
                );
              }}
            >
              {polygon}
              {state.point && state.tiles.length === 2 && (
                <line
                  x1={state.point[0]}
                  y1={state.point[1]}
                  x2={state.tiles[0]}
                  y2={state.tiles[1]}
                  stroke="#fbbf24"
                />
              )}
            </svg>
          </>
        );
      case 12:
        return (
          <>
            <p>Count each {marks[model.clue]} in the grid.</p>
            {tiles(
              model.symbols.map((i) => marks[i]),
              n + 2,
              "Symbol",
            )}
            {num(
              "Matching symbols",
              model.symbols.filter((i) => i === model.clue).length,
            )}
          </>
        );
      case 13: {
        const missing = 2 + (model.odd % 3);
        return (
          <>
            <p>Find the missing symbol in this repeating pattern.</p>
            <div className="symbols">
              {grid(10)
                .map((i) =>
                  i === missing ? "?" : marks[(i + model.clue) % (3 + level)],
                )
                .join(" ")}
            </div>
            {tiles(
              model.choices.map(
                (i) =>
                  marks[i === 0 ? (missing + model.clue) % (3 + level) : 5 + i],
              ),
              4,
              "Pattern piece",
              (i) => choose(model.choices[i] === 0),
            )}
          </>
        );
      }
      case 14:
        return (
          <>
            <p>
              Find <strong>{model.number}</strong>. Round {state.round + 1} of
              3.
            </p>
            {tiles(
              grid(n * n).map((i) =>
                i === model.odd ? model.number : model.number + 1 + i,
              ),
              n,
              "Number",
              (i) => {
                if (i !== model.odd) {
                  choose(false);
                  return;
                }
                if (state.round === 2) {
                  complete(1, "All targets found.");
                  return;
                }
                update({ round: state.round + 1 });
              },
            )}
          </>
        );
      case 15: {
        const order = state.tiles.length
          ? state.tiles
          : grid(n).map((i) => (i === 0 ? n - 1 : i - 1));
        return (
          <>
            <p>
              Move one tile to a new position to put the row in ascending order.
            </p>
            {tiles(
              order.map((i) => i + 1),
              n,
              "Tile",
              (i) => {
                if (!state.picks.length) {
                  pick(i);
                  return;
                }
                const next = [...order];
                const [value] = next.splice(state.picks[0], 1);
                next.splice(i, 0, value);
                update({ tiles: next });
                choose(sorted(next));
              },
            )}
          </>
        );
      }
      case 16: {
        const route = model.route,
          elapsed = Math.floor(state.elapsed / 480);
        const watch = elapsed < route.length;
        return (
          <>
            <p>
              {watch
                ? "Watch the moving marker."
                : "Tap the same route, from its starting square."}
            </p>
            {tiles(
              grid(n * n).map((i) =>
                watch && route[elapsed] === i
                  ? "●"
                  : state.picks.includes(i)
                    ? "•"
                    : "·",
              ),
              n,
              "Route square",
              watch
                ? undefined
                : (i) => {
                    if (i !== route[state.picks.length]) {
                      choose(false);
                      return;
                    }
                    if (state.picks.length + 1 === route.length) {
                      complete(1, "Route recalled.");
                      return;
                    }
                    pick(i);
                  },
            )}
          </>
        );
      }
      case 17:
        return (
          <>
            <p>Choose the two identical designs.</p>
            {tiles(
              model.pieces.map((i) => (
                <svg viewBox="0 0 50 50">
                  <rect
                    x="10"
                    y="10"
                    width="30"
                    height="30"
                    rx="7"
                    transform={"rotate(" + i + " 25 25)"}
                    fill="#8b5cf6"
                  />
                  <circle cx={16 + (i % 12)} cy="24" r="4" fill="#22d3ee" />
                </svg>
              )),
              3,
              "Design",
              (i) => {
                if (state.picks.includes(i)) return;
                if (!state.picks.length) {
                  pick(i);
                  return;
                }
                choose(model.pieces[i] === model.pieces[state.picks[0]]);
              },
            )}
          </>
        );
      case 18: {
        const start = model.clue % n,
          step = 1 + (level % (n - 1));
        const answer = (start + 3 * step) % n;
        return (
          <>
            <p>
              The marker moves the same number of spaces each turn, wrapping at
              the edge. Where does it land next?
            </p>
            <div className="symbols">
              {grid(3)
                .map((i) => 1 + ((start + i * step) % n))
                .join(" → ")}{" "}
              → ?
            </div>
            {tiles(
              grid(n).map((i) => i + 1),
              n,
              "Position",
              (i) => choose(i === answer),
            )}
          </>
        );
      }
      case 19: {
        const p = state.point ?? [50, 50],
          target = model.fit,
          s = state.value / 2;
        return (
          <>
            <p>Match the center and size of the dashed outline.</p>
            <svg
              className="shape-board"
              viewBox="0 0 100 100"
              onPointerDown={(e) => {
                if (active) update({ point: pointAt(e) });
              }}
            >
              <rect
                x={target.x - target.size / 2}
                y={target.y - target.size / 2}
                width={target.size}
                height={target.size}
                fill="none"
                stroke="#22d3ee"
                strokeDasharray="2 2"
              />
              <rect
                x={p[0] - s / 2}
                y={p[1] - s / 2}
                width={s}
                height={s}
                fill="#8b5cf6"
                fillOpacity=".65"
              />
            </svg>
            <div className="fit-controls">
              {["Horizontal", "Vertical", "Size"].map((label, i) => (
                <label key={label}>
                  {label}
                  <input
                    type="range"
                    min="1"
                    max={i === 2 ? 70 : 99}
                    disabled={!active}
                    value={i === 2 ? state.value : p[i]}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      update(
                        i === 2
                          ? { value: v }
                          : { point: i === 0 ? [v, p[1]] : [p[0], v] },
                      );
                    }}
                  />
                </label>
              ))}
            </div>
            <button
              className="primary"
              disabled={!active}
              onClick={() => {
                const error =
                  Math.hypot(p[0] - target.x, p[1] - target.y) +
                  Math.abs(s - target.size);
                complete(
                  Math.max(0, 1 - error / 70),
                  "Fit accuracy " +
                    Math.max(0, Math.round(100 - error / 0.7)) +
                    "%.",
                );
              }}
            >
              Check alignment
            </button>
          </>
        );
      }
      case 20: {
        const shapes = model.choices.slice(0, 3).map((i) => marks[i]);
        return (
          <>
            <p>The lower pan is heavier. Which shape is heaviest?</p>
            {[0, 1].map((i) => (
              <div className="scale" key={i}>
                <span>{shapes[i + 1]}</span>
                <span>{shapes[i]}</span>
              </div>
            ))}
            {tiles(shapes, 3, "Weight", (i) => choose(i === 0))}
          </>
        );
      }
      case 21: {
        const showing = showThen(1900 - level * 230);
        return (
          <>
            <p>
              {showing
                ? "Remember the marked squares."
                : "Select every square that had a mark."}
            </p>
            {tiles(
              grid(n * n).map((i) =>
                (showing ? model.flashes : state.picks).includes(i) ? "✦" : "·",
              ),
              n,
              "Recall square",
              showing
                ? undefined
                : (i) => {
                    if (state.picks.includes(i)) return;
                    if (!model.flashes.includes(i)) {
                      choose(false);
                      return;
                    }
                    if (state.picks.length + 1 === model.flashes.length) {
                      complete(1, "All positions found.");
                      return;
                    }
                    pick(i);
                  },
            )}
          </>
        );
      }
      case 22:
        return (
          <>
            <p>
              Pick the tile with the different {pattern ? "pattern" : "shade"}.
            </p>
            <button className="secondary" onClick={() => setPattern(!pattern)}>
              {pattern ? "Use colors" : "Use patterns"}
            </button>
            {tiles(
              grid(n * n).map((i) =>
                pattern ? (i === model.odd ? "◈" : "◇") : " ",
              ),
              n,
              "Color tile",
              (i) => choose(i === model.odd),
              (i) => ({
                background: pattern
                  ? undefined
                  : "hsl(258 73% " +
                    (51 + (i === model.odd ? 13 - level * 4 : 0)) +
                    "%)",
              }),
            )}
          </>
        );
      case 23: {
        const order = state.tiles.length ? state.tiles : model.order;
        const fragment = (i: number) => (
          <svg viewBox={(i % n) * 20 + " " + Math.floor(i / n) * 20 + " 20 20"}>
            <path d={"M0 0H" + n * 20 + "V" + n * 20 + "H0Z"} fill="#242952" />
            <circle cx={n * 10} cy={n * 10} r={n * 8} fill="#8b5cf6" />
            <path
              d={"M0 0L" + n * 20 + " " + n * 20 + "L0 " + n * 20 + "Z"}
              fill="#22d3ee"
              fillOpacity=".55"
            />
            <path
              d={"M0 " + n * 20 + "L" + n * 20 + " 0"}
              stroke="#fbbf24"
              strokeWidth="4"
            />
          </svg>
        );
        return (
          <>
            <p>Swap two fragments to reconstruct the design.</p>
            {tiles(order.map(fragment), n, "Image fragment", (i) =>
              moveTile(order, i, sorted),
            )}
          </>
        );
      }
      case 24:
        return (
          <>
            <p>
              The sequence increases by the same amount each time. What comes
              next?
            </p>
            <div className="symbols">
              {grid(4)
                .map((i) => model.first + i * model.step)
                .join(" · ")}{" "}
              · ?
            </div>
            {tiles(
              model.choices.map((i) => model.first + 4 * model.step + i),
              4,
              "Sequence answer",
              (i) => choose(model.choices[i] === 0),
            )}
          </>
        );
      default:
        return null;
    }
  };
  return (
    <div className="puzzle" aria-label={game.title + " game board"}>
      {puzzle()}
      {state.result && (
        <p role="status" className="result">
          {state.result}
        </p>
      )}
    </div>
  );
}
