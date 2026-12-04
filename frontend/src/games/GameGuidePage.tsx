import { Link, Navigate, useParams } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { categories, games, type Game } from "@percepto/shared";
import { GameInstructions } from "./GameInstructions";
import { GameTutorialVideo } from "./GameTutorialVideo";

function TutorialVideo({ game }: { game: Game }) {
  return (
    <section
      className="panel tutorial-panel"
      aria-labelledby="tutorial-heading"
    >
      <h2 id="tutorial-heading">Watch how to play</h2>
      <GameTutorialVideo game={game} />
      <p className="muted">Silent walkthrough with on-screen instructions.</p>
    </section>
  );
}

export function GameGuidePage() {
  const { slug } = useParams();
  const game = games.find((entry) => entry.slug === slug);
  if (!game) return <Navigate to="/404" replace />;

  return (
    <section className="wrap section page">
      <Link className="text-link" to="/game-guides">
        All game guides
      </Link>
      <div className="game-guide-heading">
        <h1>{game.title} guide</h1>
        <Link className="secondary" to={"/games/" + game.slug}>
          Open game
        </Link>
      </div>
      <div className="game-guide-layout">
        <TutorialVideo key={game.slug} game={game} />
        <section className="panel" aria-labelledby="game-instructions-heading">
          <h2 id="game-instructions-heading">How to play</h2>
          <GameInstructions game={game} />
        </section>
      </div>
    </section>
  );
}

export function GuideDirectory() {
  return (
    <section className="wrap section page">
      <Link className="text-link" to="/games">
        All games
      </Link>
      <h1>Game guides</h1>
      <p className="lead">
        Choose any of the {games.length} games to watch a video tutorial and
        read the rules.
      </p>
      <div className="game-guide-directory">
        {categories.map((category) => (
          <section className="panel" key={category}>
            <h2>{category}</h2>
            <ul>
              {games
                .filter((game) => game.category === category)
                .map((game) => (
                  <li key={game.slug}>
                    <Link to={"/game-guides/" + game.slug}>
                      <BookOpen size={16} aria-hidden="true" />
                      <span>
                        <strong>{game.title}</strong>
                        <span>{game.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
