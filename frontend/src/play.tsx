import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import {
  creditsPerGame,
  difficulties,
  paidMs,
  previewMs,
  previewSeconds,
  type Game,
} from "@percepto/shared";
import { useMe } from "./site";
import { api, type GameSession } from "./client";
import { GameArt } from "./Art";
import { Board, type BoardState } from "./games/Board";
import { GameInstructions } from "./games/GameInstructions";
export function PlayPage({ game }: { game: Game }) {
  const { data, isLoading } = useMe(),
    client = useQueryClient();
  const child = data?.child?.id;
  const [level, setLevel] = useState(0),
    [session, setSession] = useState<GameSession | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [sound, setSound] = useState(false),
    [remaining, setRemaining] = useState(0),
    [parent, setParent] = useState(false);
  const snapshot = useRef<BoardState | undefined>(undefined),
    pendingScore = useRef<number | null>(null),
    audio = useRef<AudioContext | null>(null),
    updating = useRef(false);
  const saveState = useCallback((s: BoardState) => {
    snapshot.current = s;
  }, []);
  const key = "percepto-session-" + game.slug + (child ?? "");
  const apply = useCallback(
    (row: GameSession) => {
      setSession(row);
      setRemaining(row.remaining);
      setLevel(row.difficulty);
      sessionStorage.setItem(key, row.id);
    },
    [key],
  );
  useEffect(() => {
    const id = sessionStorage.getItem(key);
    if (!id) return;
    let mounted = true;
    api<GameSession>("/sessions/" + id)
      .then((row) => {
        if (!mounted) return;
        if (["COMPLETED", "ABANDONED", "EXPIRED"].includes(row.status)) return;
        apply(row);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [apply, key]);
  const active =
    session?.status === "PREVIEW_ACTIVE" || session?.status === "PAID_ACTIVE";
  const expired =
    session?.status === "PREVIEW_EXPIRED" ||
    session?.status === "PAYMENT_REQUIRED";
  const paused =
    session?.status === "PREVIEW_PAUSED" || session?.status === "PAID_PAUSED";
  const transition = useCallback(
    async (action: string, extra: Record<string, unknown> = {}) => {
      if (!session || updating.current) return;
      updating.current = true;
      if (action !== "progress") setBusy(true);
      setError("");
      try {
        const row = await api<GameSession>(
          "/sessions/" + session.id + "/" + action,
          "POST",
          { state: snapshot.current, ...extra },
        );
        apply(row);
        if (action === "continue" || action === "complete")
          await client.invalidateQueries({ queryKey: ["me"] });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
        updating.current = false;
        if (pendingScore.current !== null) {
          const score = pendingScore.current;
          pendingScore.current = null;
          void transition("complete", { score });
        }
      }
    },
    [session, apply, client],
  );
  useEffect(() => {
    if (!active || !session) return;
    const deadline = Date.now() + session.remaining;
    const tick = setInterval(() => {
      const next = Math.max(0, deadline - Date.now());
      setRemaining(next);
      if (!next && !updating.current) void transition("progress");
    }, 150);
    const save = setInterval(() => {
      if (!updating.current) void transition("progress");
    }, 3000);
    return () => {
      clearInterval(tick);
      clearInterval(save);
    };
  }, [active, session, transition]);
  useEffect(() => {
    function hide() {
      if (document.hidden && active) void transition("pause");
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [active, transition]);
  const start = async (newAttempt = false) => {
    setBusy(true);
    setError("");
    try {
      const row = await api<GameSession>(
        "/games/" + game.slug + "/preview",
        "POST",
        { difficulty: level, childId: child, newAttempt },
      );
      snapshot.current = undefined;
      apply(row);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const finish = (score: number) => {
    if (sound && audio.current) {
      const osc = audio.current.createOscillator(),
        gain = audio.current.createGain();
      osc.frequency.value = 528;
      gain.gain.value = 0.11;
      osc.connect(gain).connect(audio.current.destination);
      osc.start();
      osc.stop(audio.current.currentTime + 0.16);
    }
    if (updating.current) pendingScore.current = score;
    else void transition("complete", { score });
  };
  const personal = useQuery({
    queryKey: ["best", game.slug],
    queryFn: () =>
      api<{ game: string; score: number }[]>("/users/me/achievements"),
    enabled: !!data?.user && !child && !active,
  });
  const finished = session?.status === "COMPLETED";
  const ended =
    finished ||
    session?.status === "ABANDONED" ||
    session?.status === "EXPIRED";
  return (
    <section className="wrap section page">
      <Link className="text-link" to="/games">
        All games
      </Link>
      <div className="play-layout">
        <article className="panel">
          <div className="card-category">
            <span>{game.category}</span>
            <span>{difficulties[level]}</span>
          </div>
          <h1>{game.title}</h1>
          <p className="lead">{game.description}</p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {!session || ended ? (
            <div className="actions">
              <label>
                Difficulty{" "}
                <select
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                >
                  {difficulties.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="primary"
                disabled={busy || isLoading}
                onClick={() => void start(!!session)}
              >
                {session ? <RotateCcw size={16} /> : <Play size={16} />}{" "}
                {session ? "New attempt" : "Start game"}
              </button>
              <Link className="secondary" to={"/game-guides/" + game.slug}>
                Watch tutorial
              </Link>
            </div>
          ) : (
            <>
              <div className="play-controls">
                {active && (
                  <button
                    className="secondary small"
                    disabled={busy}
                    onClick={() => void transition("pause")}
                  >
                    <Pause size={16} /> Pause
                  </button>
                )}
                {paused && (
                  <button
                    className="primary small"
                    disabled={busy}
                    onClick={() => void transition("resume")}
                  >
                    <Play size={16} /> Resume
                  </button>
                )}
                <button
                  className="secondary small"
                  aria-pressed={sound}
                  onClick={() => {
                    if (!sound) {
                      audio.current ??= new AudioContext();
                      void audio.current.resume();
                    }
                    setSound(!sound);
                  }}
                >
                  {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound{" "}
                  {sound ? "on" : "off"}
                </button>
                <Link
                  className="secondary small"
                  to="/games"
                  onClick={() => {
                    void transition("pause");
                  }}
                >
                  Exit
                </Link>
              </div>
              <div className="game-timer">
                <span>
                  {session.status.startsWith("PAID")
                    ? "Paid session"
                    : "Complimentary preview"}
                </span>
                <span>{Math.ceil(remaining / 1000)}s</span>
              </div>
              <div
                className="meter"
                role="progressbar"
                aria-label="Time remaining"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(
                  (100 * remaining) /
                    (session.status.startsWith("PAID") ? paidMs : previewMs),
                )}
              >
                <div
                  style={{
                    width:
                      (100 * remaining) /
                        (session.status.startsWith("PAID")
                          ? paidMs
                          : previewMs) +
                      "%",
                  }}
                />
              </div>
            </>
          )}
          {expired && (
            <div className="alert-panel">
              <h2>
                {child
                  ? "Gameplay has ended"
                  : "Your complimentary preview has ended."}
              </h2>
              {child ? (
                <>
                  <p>Ask your parent or guardian to help you continue.</p>
                  <button
                    className="secondary small"
                    aria-expanded={parent}
                    onClick={() => setParent(!parent)}
                  >
                    Parent authorization
                  </button>
                  {parent && (
                    <form
                      className="form"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const parentPassword = new FormData(
                          event.currentTarget,
                        ).get("password");
                        event.currentTarget.reset();
                        void transition("continue", { parentPassword });
                      }}
                    >
                      <label>
                        Parent password
                        <input
                          type="password"
                          name="password"
                          maxLength={128}
                          required
                        />
                      </label>
                      <p>
                        Authorize this attempt using {creditsPerGame} Gaming
                        Credits from your wallet.
                      </p>
                      <button className="secondary" disabled={busy}>
                        Authorize gameplay
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <>
                  <p>
                    Continue this attempt for {creditsPerGame} Gaming Credits.
                    A paid attempt lasts up to {paidMs / 60000} minutes.
                  </p>
                  {data?.user ? (
                    <>
                      <p>
                        Available: {data.user.credits.toLocaleString()} Gaming
                        Credits
                        {data.user.credits >= creditsPerGame
                          ? " · After deduction: " +
                            (data.user.credits - creditsPerGame).toLocaleString()
                          : ""}
                      </p>
                      <div className="actions">
                        <button
                          className="primary"
                          disabled={
                            busy || data.user.credits < creditsPerGame
                          }
                          onClick={() => void transition("continue")}
                        >
                          Continue for {creditsPerGame} Credits
                        </button>
                        {data.user.credits < creditsPerGame && (
                          <Link className="secondary" to="/credits">
                            Buy Credits
                          </Link>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="actions">
                      <Link
                        className="primary"
                        to={
                          "/login?next=" +
                          encodeURIComponent("/games/" + game.slug)
                        }
                      >
                        Log in to continue
                      </Link>
                      <Link className="secondary" to="/register">
                        Register
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          {paused && (
            <div className="alert-panel" role="status">
              Game paused.
            </div>
          )}
          {session && !paused && !expired && (
            <Board
              key={session.id}
              game={game}
              seed={session.seed}
              level={session.difficulty}
              active={!!active && remaining > 0 && !busy}
              snapshot={snapshot.current ?? session.state ?? undefined}
              onState={saveState}
              onDone={finish}
            />
          )}
          {finished && (
            <p className="notice" role="status">
              Score: {session.score?.toLocaleString()}.
            </p>
          )}
        </article>
        <aside className="panel">
          <GameArt game={game} />
          <h2>How to play</h2>
          <GameInstructions game={game} />
          {!child && (
            <p className="muted">
              {previewSeconds}-second eligible preview · {creditsPerGame} Gaming
              Credits per paid attempt.
            </p>
          )}
          {personal.data?.find((r) => r.game === game.slug) && (
            <p>
              Personal best:{" "}
              {personal.data.find((r) => r.game === game.slug)?.score}
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
