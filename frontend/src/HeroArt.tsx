import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

export function HeroArt() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function tick(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, 520, 410);
      for (let i = 0; i < 38; i++) {
        const x = (i * 97 + 17) % 515;
        const y = (i * 43 + 28) % 400;
        ctx.globalAlpha =
          0.2 + 0.18 * Math.sin((reduced.matches ? 0 : time) / 900 + i);
        ctx.fillStyle = i % 4 ? "#a78bfa" : "#4fe3f0";
        ctx.beginPath();
        ctx.arc(x, y, i % 5 === 0 ? 2.4 : 1, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced.matches) frame = requestAnimationFrame(tick);
    }

    tick(0);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="hero-art" aria-hidden="true">
      <canvas ref={canvas} width="520" height="410" />
      <motion.svg
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        viewBox="0 0 520 410"
      >
        <defs>
          <linearGradient id="block" x2=".9" y2="1">
            <stop stopColor="#6a4cdb" />
            <stop offset="1" stopColor="#211953" />
          </linearGradient>
          <linearGradient id="path">
            <stop stopColor="#7e65f2" />
            <stop offset="1" stopColor="#51d6fa" />
          </linearGradient>
          <pattern
            id="stars"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="#9a8fe0" opacity=".3" />
          </pattern>
        </defs>
        <rect
          x="40"
          y="32"
          width="420"
          height="340"
          rx="90"
          fill="url(#stars)"
        />
        <circle
          cx="272"
          cy="205"
          r="145"
          fill="none"
          stroke="#514788"
          opacity=".55"
        />
        <circle
          cx="272"
          cy="205"
          r="173"
          fill="none"
          stroke="#514788"
          opacity=".37"
          strokeDasharray="4 7"
        />
        <path
          d="M53 279H121Q145 279 145 255V214Q145 188 172 188H211M314 212H365Q392 212 392 186V142H463"
          fill="none"
          stroke="#24215d"
          strokeWidth="23"
          strokeLinecap="round"
        />
        <path
          d="M53 279H121Q145 279 145 255V214Q145 188 172 188H211M314 212H365Q392 212 392 186V142H463"
          fill="none"
          stroke="url(#path)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <g transform="translate(260 202) rotate(-15)">
          <rect
            x="-76"
            y="-70"
            width="152"
            height="152"
            rx="35"
            fill="#17143b"
            stroke="#956fed"
            strokeWidth="2"
          />
          <rect
            x="-76"
            y="-78"
            width="152"
            height="152"
            rx="35"
            fill="url(#block)"
            stroke="#b491ff"
            strokeWidth="2"
          />
          {["◆", "2", "✦", "5", "✳", "7", "◈", "3", "●"].map((mark, i) => (
            <g
              key={mark}
              transform={`translate(${-55 + (i % 3) * 37} ${-59 + Math.floor(i / 3) * 37})`}
            >
              <rect
                width="32"
                height="32"
                rx="7"
                fill={i === 4 ? "#ac8af8" : "#413281"}
                stroke="#b291f6"
                strokeOpacity=".37"
              />
              <text
                x="16"
                y="21"
                fill={i === 4 ? "#241747" : "#d7cbfb"}
                fontSize="17"
                textAnchor="middle"
              >
                {mark}
              </text>
            </g>
          ))}
        </g>
        <g transform="translate(150 114) rotate(19)">
          <rect
            x="-25"
            y="-25"
            width="50"
            height="50"
            rx="12"
            fill="#24245c"
            stroke="#836bfd"
          />
          <path d="M0-12L11 9H-11Z" fill="#a88eff" />
        </g>
        <g transform="translate(400 278) rotate(9)">
          <rect
            x="-33"
            y="-33"
            width="66"
            height="66"
            rx="16"
            fill="#193b56"
            stroke="#58d5ef"
          />
          <circle r="19" fill="none" stroke="#67e0f3" strokeWidth="3" />
          <path
            d="M0-10V0L7 5"
            fill="none"
            stroke="#67e0f3"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <g transform="translate(316 337) rotate(-13)">
          <rect
            x="-26"
            y="-26"
            width="52"
            height="52"
            rx="13"
            fill="#32245a"
            stroke="#ab84fc"
          />
          <path d="M-12 0H12M0-12V12" stroke="#e0c5ff" strokeWidth="3" />
        </g>
        <circle cx="53" cy="279" r="6" fill="#a38bff" />
        <circle cx="463" cy="142" r="6" fill="#6ce9fb" />
        <circle cx="351" cy="75" r="5" fill="#9f83ff" />
      </motion.svg>
    </div>
  );
}
