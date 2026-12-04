import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { policyVersion } from "@percepto/shared";
import { Faq, useMe } from "./site";
import { GuidedTour } from "./guide";
import { BusinessContact } from "./merchant";
import { legal } from "./policies";
export const supportLinks = [
  ["Contact Us", "/contact"],
  ["Help Center", "/support"],
  ["FAQ", "/faq"],
  ["Refund Requests", "/dashboard/refunds"],
];
const info: Record<string, [string, string]> = {
  "how-to-play": [
    "How to play",
    "Use this guide to find a game, start a preview, and understand what happens when you continue.",
  ],
  about: [
    "About Braincepto",
    "Braincepto is a browser arcade with 25 original games that challenge memory, perception, precision, intuition, logic, and numerical thinking. Play on desktop, tablet, or mobile.",
  ],
  support: [
    "Help center",
    "Find answers to common questions or open a support ticket from your dashboard.",
  ],
  faq: [
    "Frequently asked questions",
    "Find answers about previews, game sessions, Gaming Credits, and family play.",
  ],
  "404": ["Page not found", "The requested page is unavailable."],
  "500": [
    "Something went wrong",
    "Braincepto could not load this page. Try again in a moment.",
  ],
  maintenance: [
    "Maintenance",
    "Braincepto is temporarily unavailable. Check back later.",
  ],
  "access-denied": [
    "Access denied",
    "This page requires a different level of access.",
  ],
};
export function InfoPage() {
  const { data } = useMe();
  const { page = "404" } = useParams(),
    policy = legal.find((p) => p.slug === page),
    item = info[page];
  if (page === "contact")
    return (
      <section className="wrap section page">
        <h1>Contact support</h1>
        <p className="lead">
          Get help with Braincepto games, your account, Gaming Credits, or an
          order.
        </p>
        <div className="split contact-panels">
          <section className="panel" aria-labelledby="contact-company">
            <h2 id="contact-company">Company details</h2>
            <BusinessContact />
          </section>
          <section className="panel" aria-labelledby="contact-ticket">
            <h2 id="contact-ticket">Open a support ticket</h2>
            <p>
              Sign in to send a message and follow the replies. For a game
              issue, include the game name and what happened. For an order
              issue, include your order reference.
            </p>
            <div className="actions">
              <Link className="primary" to="/dashboard/support">
                Go to support tickets
              </Link>
              <Link className="secondary" to="/support">
                Visit the Help Center
              </Link>
            </div>
          </section>
        </div>
      </section>
    );
  if (page === "legal")
    return (
      <section className="wrap section page">
        <h1>Policies and terms</h1>
        <p className="lead">
          Read how Braincepto handles accounts, privacy, game credits and orders.
        </p>
        <nav className="policy-directory" aria-label="Braincepto policies">
          {legal.map(({ slug, title, summary }) => (
            <Link key={slug} className="panel policy-card" to={"/" + slug}>
              <h2>{title}</h2>
              <ArrowUpRight size={19} aria-hidden="true" />
              <p>{summary}</p>
            </Link>
          ))}
        </nav>
        <div className="actions">
          <Link className="text-link" to="/contact">
            Contact Braincepto
          </Link>
        </div>
        <section className="prose-content" aria-labelledby="legal-operator">
          <h2 id="legal-operator">Company details</h2>
          <BusinessContact />
        </section>
      </section>
    );
  if (!policy && !item) return <Navigate to="/404" replace />;
  if (policy)
    return (
      <article className="wrap section page">
        <div className="prose-content">
          <Link className="text-link" to="/legal">
            All policies
          </Link>
          <h1>{policy.title}</h1>
          <p className="lead">{policy.summary}</p>
          <p className="muted">Version {policyVersion}</p>
          <section aria-labelledby="policy-operator">
            <h2 id="policy-operator">Company details</h2>
            <BusinessContact />
          </section>
          {policy.parts.map(([title, copy, resource]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{copy}</p>
              {resource && (
                <a className="text-link" href={resource.href}>
                  {resource.label}
                </a>
              )}
            </section>
          ))}
          <div className="actions">
            <Link className="text-link" to="/contact">
              Contact support
            </Link>
            {policy.slug === "refund-policy" && (
              <Link className="text-link" to="/dashboard/refunds">
                Request a refund review
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  const [title, copy] = item;
  return (
    <section className="wrap section page">
      <h1>{title}</h1>
      <p className="lead">{copy}</p>
      {page === "how-to-play" && <GuidedTour child={Boolean(data?.child)} />}
      {["faq", "support"].includes(page) && <Faq />}
      <div className="actions">
        {page === "how-to-play" && (
          <Link className="secondary" to="/game-guides">
            Browse all game guides
          </Link>
        )}
        {page === "support" ? (
          <Link className="primary" to="/dashboard/support">
            Open support tickets
          </Link>
        ) : (
          <Link className="primary" to="/games">
            Explore games
          </Link>
        )}
      </div>
    </section>
  );
}
