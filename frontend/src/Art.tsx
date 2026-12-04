import { useId } from "react";
import type { Game } from "@percepto/shared";

const inks: Record<string, readonly [string, string, string]> = {
  Logic: ["#173b64", "#a4e6fb", "#264c81"],
  Memory: ["#35275d", "#d5c0ff", "#653e79"],
  Numbers: ["#48305f", "#fae1a9", "#805984"],
  Perception: ["#164b53", "#a1f0d8", "#267879"],
  Precision: ["#282d70", "#d7e2ff", "#484992"],
};
const numbers = ["1", "5", "3", "4", "2", "6"];

export function GameArt({ game }: { game: Game }) {
  const pattern = useId();
  const [paper, ink, light] = inks[game.category] ?? inks.Logic;
  const tilt = [-9, -3, 5, 10][game.index % 4];
  return (
    <svg
      className="game-art"
      viewBox="0 0 280 154"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={pattern}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".55" fill={ink} opacity=".48" />
        </pattern>
      </defs>
      <rect width="280" height="154" fill={paper} />
      <path d="M0 109 280 32V154H0Z" fill={`url(#${pattern})`} />
      <path
        d="M16 31V16h15m218 0h15v15M16 122v16h15m218 0h15v-16"
        stroke={ink}
        opacity=".6"
        fill="none"
      />
      <g transform={`translate(140 77) rotate(${tilt})`}>
        {game.slug === "perfect-pour" ? (
          <>
            <path
              d="M-36-43h72l-9 83h-54Z"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            <path
              d="M-32-2c17-10 35 11 64 1l-5 41h-54Z"
              fill="#d7654c"
              stroke={ink}
              strokeWidth="2"
            />
            <path
              d="M36-30h13m-14 18h10m-12 18h10"
              stroke={ink}
              strokeWidth="2"
            />
          </>
        ) : game.slug === "equal-cut" ? (
          <>
            <path
              d="M-53-31 6-48l49 26-9 49L0 48l-52-17Z"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            <path d="M-53-31 6-48l49 26-7 35L-52 6Z" fill={paper} />
            <path
              d="M-53-31 6-48l49 26-9 49L0 48l-52-17Z"
              fill="none"
              stroke={ink}
              strokeWidth="2.5"
            />
            <path
              d="M-69 5 71 15"
              stroke="#aa462e"
              strokeWidth="4"
              strokeDasharray="6 5"
            />
          </>
        ) : game.slug === "color-sense" ? (
          <>
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                x={-50 + (i % 3) * 34}
                y={-50 + Math.floor(i / 3) * 34}
                width="30"
                height="30"
                rx="3"
                stroke={ink}
                strokeWidth="2"
                fill={i === 5 ? light : paper}
              />
            ))}
          </>
        ) : game.slug === "size-wise" ? (
          <>
            <circle
              cx="-56"
              cy="13"
              r="14"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            <circle
              cx="-13"
              cy="5"
              r="22"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            <circle
              cx="45"
              cy="-6"
              r="33"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            <path d="M-76 32h161" stroke={ink} strokeWidth="2" />
          </>
        ) : game.slug === "crowd-count" || game.slug === "quick-count" ? (
          <>
            {Array.from({ length: 15 }, (_, i) => (
              <circle
                key={i}
                cx={-64 + (i % 5) * 32}
                cy={-33 + Math.floor(i / 5) * 32 + (i % 2) * 5}
                r={i % 4 === 0 ? 8 : 5}
                fill={i % 4 === 0 ? light : ink}
                stroke={ink}
                strokeWidth="1.5"
              />
            ))}
          </>
        ) : game.category === "Logic" ? (
          <>
            <path
              d="M-63 42V-28h34V11h49v-44h45"
              stroke={ink}
              strokeWidth="20"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M-63 42V-28h34V11h49v-44h45"
              stroke={light}
              strokeWidth="12"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="-63" cy="42" r="9" fill={ink} />
            <circle
              cx="65"
              cy="-33"
              r="10"
              fill="#d7654c"
              stroke={ink}
              strokeWidth="2"
            />
            <path d="M-4 3v16m45-60v16M-71-9h16" stroke={ink} strokeWidth="2" />
          </>
        ) : game.category === "Memory" ? (
          <>
            {[-59, -21, 17].map((x, i) => (
              <g key={x} transform={`translate(${x} ${i === 1 ? -29 : -19})`}>
                <rect x="4" y="5" width="43" height="57" rx="4" fill={ink} />
                <rect
                  width="43"
                  height="57"
                  rx="4"
                  fill={i === 1 ? light : paper}
                  stroke={ink}
                  strokeWidth="2"
                />
                <text
                  x="22"
                  y="35"
                  textAnchor="middle"
                  fontSize="25"
                  fill={ink}
                >
                  {i === 1 ? game.mark : "◆"}
                </text>
              </g>
            ))}
          </>
        ) : game.category === "Numbers" ? (
          <>
            <rect
              x="-60"
              y="-43"
              width="124"
              height="86"
              fill={ink}
              transform="translate(5 5)"
            />
            {numbers.map((number, i) => (
              <g
                key={number}
                transform={`translate(${-60 + (i % 3) * 42} ${-43 + Math.floor(i / 3) * 44})`}
              >
                <rect
                  width="40"
                  height="42"
                  fill={i === game.index % 6 ? paper : light}
                  stroke={ink}
                  strokeWidth="2"
                />
                <text
                  x="20"
                  y="29"
                  textAnchor="middle"
                  fill={ink}
                  fontFamily="Georgia,serif"
                  fontSize="23"
                >
                  {number}
                </text>
              </g>
            ))}
          </>
        ) : game.category === "Perception" ? (
          <>
            <path
              d="M-77 0Q0-85 77 0 0 85-77 0Z"
              fill={light}
              stroke={ink}
              strokeWidth="2"
            />
            <circle r="37" fill={paper} stroke={ink} strokeWidth="2" />
            <circle
              r="25"
              fill="none"
              stroke={ink}
              strokeWidth="1.5"
              strokeDasharray="1 3"
            />
            <circle cx={(game.index % 3) * 4 - 4} cy="-2" r="13" fill={ink} />
            <circle cx="4" cy="-7" r="4" fill={light} />
          </>
        ) : (
          <>
            <path
              d="M-67 36h134M-67 29v14m134-14v14"
              stroke={ink}
              strokeWidth="2"
            />
            <circle
              r="41"
              cy="-7"
              fill={light}
              stroke={ink}
              strokeWidth="2.5"
            />
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M0-40v5"
                stroke={ink}
                strokeWidth="1.6"
                transform={`translate(0 -7) rotate(${i * 30})`}
              />
            ))}
            <path
              d={game.index % 2 ? "M0-7L-14-28M0-7l21 6" : "M0-7v-23M0-7l19 10"}
              stroke={ink}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cy="-7" r="4" fill="#d7654c" stroke={ink} />
          </>
        )}
      </g>
    </svg>
  );
}
