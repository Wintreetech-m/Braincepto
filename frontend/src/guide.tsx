import { useState } from "react";
import { BookOpen, Clock3, LayoutGrid, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { creditsPerGame, paidMs, previewSeconds } from "@percepto/shared";

const sessionMinutes = paidMs / 60000;

const steps = [
  {
    label: "Choose a game",
    title: "Find the kind of challenge you enjoy.",
    description:
      "Browse the catalogue by category or search by name. Open a game to read its instructions, choose a difficulty, and see what a successful attempt looks like.",
    detail: "Try Water Works for logic or Number Nest for an ordering puzzle.",
    icon: LayoutGrid,
    link: "/games",
    action: "Browse the catalogue",
  },
  {
    label: "Start a preview",
    title: "Get a feel for the game first.",
    description: `An eligible preview gives you ${previewSeconds} seconds of play. The timer starts when you start the game, so you can read the instructions first. You can pause an active preview from the game screen.`,
    detail: "You can try an eligible preview as a guest.",
    icon: Clock3,
    link: "/games/water-works",
    action: "Open Water Works",
  },
  {
    label: "Continue an attempt",
    title: "Use credits when you’re ready to continue.",
    description: `When the preview ends, an eligible player can choose to spend ${creditsPerGame} Gaming Credits to continue. Confirm the deduction on the game screen. A paid session covers one attempt and lasts up to ${sessionMinutes} minutes.`,
    detail: "Your wallet balance is shown before you confirm.",
    icon: Wallet,
    link: "/credits",
    action: "See credit pricing",
  },
  {
    label: "Track your progress",
    title: "Return to your games and activity.",
    description:
      "Use your dashboard to revisit game history, personal bests, and favourites. Your wallet shows your available credits and recent movements. Find purchases and receipts in Transactions.",
    detail: "Sign in to see activity associated with your account.",
    icon: BookOpen,
    link: "/dashboard",
    action: "Open the dashboard",
  },
];

export function GuidedTour({ child = false }: { child?: boolean }) {
  const [selected, setSelected] = useState(0);
  const visible = child ? steps.slice(0, 2) : steps;
  const index = Math.min(selected, visible.length - 1);
  const step = visible[index];
  const Icon = step.icon;

  return (
    <div className="tour">
      <div className="tour-navigation" role="group" aria-label="Tour steps">
        {visible.map((item, stepIndex) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={stepIndex === index}
            aria-controls="tour-step"
            onClick={() => setSelected(stepIndex)}
          >
            <span aria-hidden="true">{stepIndex + 1}</span>
            {item.label}
          </button>
        ))}
      </div>
      <article id="tour-step" className="tour-content" aria-live="polite">
        <div className="tour-icon">
          <Icon size={22} aria-hidden="true" />
        </div>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
        <p className="tour-detail">{step.detail}</p>
        <Link className="text-link" to={step.link}>
          {step.action}
        </Link>
      </article>
    </div>
  );
}
