import type { Game } from "@percepto/shared";
import { instructions } from "./instructions";

export function GameInstructions({ game }: { game: Game }) {
  const [goal, steps, example] = instructions[game.slug];

  return (
    <div className="game-instructions">
      <p>{goal}</p>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <aside className="worked-example" aria-label="Worked example">
        <strong>Worked example</strong>
        <p>{example}</p>
      </aside>
    </div>
  );
}
