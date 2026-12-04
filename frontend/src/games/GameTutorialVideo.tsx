import type { Game } from "@percepto/shared";

export function GameTutorialVideo({
  game,
  preload = "metadata",
}: {
  game: Game;
  preload?: "none" | "metadata";
}) {
  const asset = "/tutorials/" + game.slug;

  return (
    <video
      key={game.slug}
      aria-label={game.title + " tutorial video"}
      controls
      playsInline
      preload={preload}
      poster={asset + ".jpg"}
      src={asset + ".mp4"}
    >
      <a href={asset + ".mp4"}>Open the tutorial video</a>
    </video>
  );
}
