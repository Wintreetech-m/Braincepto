import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  ChevronDown,
  Coins,
  Cookie,
  Focus,
  Gamepad2,
  Grid2X2,
  Hash,
  Heart,
  House,
  LifeBuoy,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  ShieldCheck,
  Target,
  Timer,
  Trophy,
  UserCircle,
  UserPlus,
  X,
} from "lucide-react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { create } from "zustand";
import {
  categories,
  creditsPerGame,
  currencies,
  dailyGame,
  featured,
  games,
  money,
  previewSeconds,
  pricing,
  quote,
  type Currency,
  type Game,
} from "@percepto/shared";
import { api, type Me } from "./client";
import { GameArt } from "./Art";
import { HeroArt } from "./HeroArt";
import { GuidedTour } from "./guide";
import { GameTutorialVideo } from "./games/GameTutorialVideo";
const PlayPage = lazy(() =>
  import("./play").then((m) => ({ default: m.PlayPage })),
);
const GameGuidePage = lazy(() =>
  import("./games/GameGuidePage").then((m) => ({ default: m.GameGuidePage })),
);
const GuideDirectory = lazy(() =>
  import("./games/GameGuidePage").then((m) => ({ default: m.GuideDirectory })),
);
const AccountPage = lazy(() =>
  import("./account").then((m) => ({ default: m.AccountPage })),
);
const AdminPage = lazy(() =>
  import("./account").then((m) => ({ default: m.AdminPage })),
);
const AuthPage = lazy(() =>
  import("./account").then((m) => ({ default: m.AuthPage })),
);
const Checkout = lazy(() =>
  import("./account").then((m) => ({ default: m.Checkout })),
);
const ParentMode = lazy(() =>
  import("./account").then((m) => ({ default: m.ParentMode })),
);
const PaymentResult = lazy(() =>
  import("./account").then((m) => ({ default: m.PaymentResult })),
);
const Receipt = lazy(() =>
  import("./account").then((m) => ({ default: m.Receipt })),
);
import { InfoPage, supportLinks } from "./info";
import { legal } from "./policies";
import { BusinessContact } from "./merchant";
export const useMe = () =>
  useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/auth/me") });
const useStore = create<{
  amount: number;
  currency: Currency;
  setAmount: (amount: number) => void;
  setCurrency: (currency: Currency) => void;
}>((set) => ({
  amount: pricing.initial,
  currency: "USD",
  setAmount: (amount) => set({ amount }),
  setCurrency: (currency) => set({ currency }),
}));
const sectionIcons = [Brain, Grid2X2, Hash, Focus, Target];
const nav = [
  ["Home", "/"],
  ["Games", "/games"],
  ["How to play", "/how-to-play"],
  ["Get Points", "/points"],
  ["About", "/about"],
];
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src="/favicon.svg" alt="" width="44" height="44" />
      Braincepto<span>.</span>
    </Link>
  );
}
const wideArcadeLayout = "(min-width: 921px)";
const arcadeLinks = [
  { label: "Home", path: "/", icon: House },
  { label: "All games", path: "/games", icon: Gamepad2 },
  { label: "Daily challenge", path: "/daily-challenge", icon: Target },
  { label: "Video guides", path: "/game-guides", icon: BookOpen },
  { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
];

function Header({
  railOpen,
  toggleRail,
  closeMobileRail,
}: {
  railOpen: boolean;
  toggleRail: () => void;
  closeMobileRail: () => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { data } = useMe();
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const searchInput = useRef<HTMLInputElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const profile = useRef<HTMLDetailsElement>(null);
  useEffect(() => setSearchOpen(false), [location.key]);
  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);
  const user = data?.user;
  return (
    <header className="top">
      <div className="top-inner">
        <div className="header-tools">
          <button
            type="button"
            id="arcade-rail-toggle"
            className="header-icon"
            aria-label={railOpen ? "Hide sidebar" : "Show sidebar"}
            title={railOpen ? "Hide sidebar" : "Show sidebar"}
            aria-expanded={railOpen}
            aria-controls="arcade-navigation"
            onClick={() => {
              if (profile.current) profile.current.open = false;
              setSearchOpen(false);
              toggleRail();
            }}
          >
            {railOpen ? (
              <PanelLeftClose aria-hidden="true" />
            ) : (
              <PanelLeftOpen aria-hidden="true" />
            )}
          </button>
          <button
            ref={searchToggle}
            className="header-icon"
            aria-label={searchOpen ? "Close search" : "Search games"}
            title="Search games"
            aria-expanded={searchOpen}
            aria-controls="header-search"
            onClick={() => {
              if (profile.current) profile.current.open = false;
              closeMobileRail();
              setSearchOpen(!searchOpen);
            }}
          >
            {searchOpen ? (
              <X aria-hidden="true" />
            ) : (
              <Search aria-hidden="true" />
            )}
          </button>
          <Link
            className="header-icon header-daily-shortcut"
            to="/daily-challenge"
            aria-label="Daily challenge"
            title="Daily challenge"
          >
            <Target aria-hidden="true" />
          </Link>
          <Link
            className="header-icon header-shortcut"
            to="/games"
            aria-label="All games"
            title="All games"
          >
            <Gamepad2 aria-hidden="true" />
          </Link>
        </div>
        <Brand />
        <div className="header-tools header-account">
          <Link
            className="header-icon header-shortcut"
            to="/game-guides"
            aria-label="Video guides"
            title="Video guides"
          >
            <BookOpen aria-hidden="true" />
          </Link>
          <Link
            className="header-icon header-leaderboard"
            to="/leaderboard"
            aria-label="Leaderboard"
            title="Leaderboard"
          >
            <Trophy aria-hidden="true" />
          </Link>
          <Link
            className="header-icon"
            to="/contact"
            aria-label="Contact support"
            title="Contact support"
          >
            <LifeBuoy aria-hidden="true" />
          </Link>
          {data?.child ? (
            <Link
              className="header-icon"
              to="/parent-mode"
              aria-label="Parent access"
              title="Parent access"
            >
              <ShieldCheck aria-hidden="true" />
            </Link>
          ) : user ? (
            <>
              <Link
                className="header-icon header-optional"
                to="/dashboard/point-box"
                aria-label={`Point Box, ${user.credits.toLocaleString()} Points`}
                title={`${user.credits.toLocaleString()} Points`}
              >
                <Coins aria-hidden="true" />
              </Link>
              <details ref={profile} key={location.key}>
                <summary
                  className="header-icon"
                  aria-label={`Account menu for ${user.name}`}
                  title="Account menu"
                  onClick={() => {
                    setSearchOpen(false);
                    closeMobileRail();
                  }}
                >
                  <UserCircle aria-hidden="true" />
                </summary>
                <div className="profile-menu">
                  {[
                    ["My Dashboard", ""],
                    ["My Point Box", "/point-box"],
                    ["Transaction History", "/transactions"],
                    ["Account Settings", "/settings"],
                  ].map(([name, path]) => (
                    <Link key={path} to={"/dashboard" + path}>
                      {name}
                    </Link>
                  ))}
                  {user.role === "ADMIN" && (
                    <Link to="/admin">Administration</Link>
                  )}
                  <button
                    onClick={async () => {
                      await api("/auth/logout", "POST", {});
                      await client.invalidateQueries({ queryKey: ["me"] });
                    }}
                  >
                    Log out
                  </button>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link
                className="header-icon"
                to="/login"
                aria-label="Log in"
                title="Log in"
              >
                <LogIn aria-hidden="true" />
              </Link>
              <Link
                className="header-icon header-accent header-optional"
                to="/register"
                aria-label="Create account"
                title="Create account"
              >
                <UserPlus aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
      <form
        id="header-search"
        className="arcade-search"
        role="search"
        aria-label="Arcade"
        hidden={!searchOpen}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setSearchOpen(false);
            searchToggle.current?.focus();
          }
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const search = String(
            new FormData(event.currentTarget).get("query") ?? "",
          ).trim();
          setSearchOpen(false);
          navigate(
            search ? "/games?q=" + encodeURIComponent(search) : "/games",
          );
        }}
      >
        <input
          ref={searchInput}
          name="query"
          type="search"
          aria-label="Search the arcade"
          placeholder="Find a game"
          maxLength={80}
        />
        <button
          className="header-icon"
          type="submit"
          aria-label="Find games"
          title="Find games"
        >
          <Search aria-hidden="true" />
        </button>
      </form>
    </header>
  );
}
function ArcadeRail({ open }: { open: boolean }) {
  const { data } = useMe();
  const location = useLocation();
  const selectedCategory = new URLSearchParams(location.search).get("category");

  return (
    <nav
      id="arcade-navigation"
      className="arcade-rail"
      aria-label="Arcade navigation"
      hidden={!open}
    >
      {arcadeLinks.map(({ label, path, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === "/"}
          className={({ isActive }) =>
            isActive && !(path === "/games" && selectedCategory)
              ? "rail-active"
              : undefined
          }
        >
          <Icon size={19} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <p>Categories</p>
      {categories.map((category, index) => {
        const Icon = sectionIcons[index];
        const active =
          location.pathname === "/games" && selectedCategory === category;
        return (
          <Link
            key={category}
            className={active ? "rail-active" : undefined}
            aria-current={active ? "page" : undefined}
            to={"/games?category=" + category}
          >
            <Icon size={18} aria-hidden="true" />
            {category}
          </Link>
        );
      })}
      <div className="rail-secondary">
        {!data?.child && (
          <NavLink to="/points">
            <Coins size={18} aria-hidden="true" />
            Get Points
          </NavLink>
        )}
        <NavLink to="/how-to-play">
          <Play size={18} aria-hidden="true" />
          How to play
        </NavLink>
        <NavLink to="/about">
          <Focus size={18} aria-hidden="true" />
          About
        </NavLink>
        <NavLink to="/contact">
          <LifeBuoy size={18} aria-hidden="true" /> Contact support
        </NavLink>
        {!data?.child && !data?.user && (
          <NavLink className="rail-register" to="/register">
            <UserPlus size={18} aria-hidden="true" />
            Create account
          </NavLink>
        )}
      </div>
    </nav>
  );
}
const cookiePreferenceKey = "percepto-cookie-preference";

function CookieNotice({
  onChoose,
}: {
  onChoose: (choice: "all" | "necessary") => void;
}) {
  return (
    <aside className="cookie-notice" aria-labelledby="cookie-notice-title">
      <div className="cookie-notice-copy">
        <Cookie size={22} aria-hidden="true" />
        <div>
          <h2 id="cookie-notice-title">Your cookie choice</h2>
          <p>
            Essential cookies keep sign-in and game previews working. We
            currently use no optional tracking cookies.
          </p>
          <Link className="text-link" to="/cookie-policy">
            Cookie policy
          </Link>
        </div>
      </div>
      <div className="cookie-notice-actions">
        <button
          className="primary small"
          type="button"
          onClick={() => onChoose("all")}
        >
          Accept all
        </button>
        <button
          className="secondary small"
          type="button"
          onClick={() => onChoose("necessary")}
        >
          Reject optional
        </button>
      </div>
    </aside>
  );
}

function Footer({ showCookieSettings }: { showCookieSettings: () => void }) {
  const { data } = useMe();
  const directory = [
    [
      "Explore",
      Gamepad2,
      [
        ...nav.filter((_, i) => i < 3),
        ["Daily Challenge", "/daily-challenge"],
        ["Leaderboard", "/leaderboard"],
      ],
    ],
    [
      "Account",
      Coins,
      [
        ["Log in", "/login"],
        ["Register", "/register"],
        ["Dashboard", "/dashboard"],
        ["Point Box", "/dashboard/point-box"],
        ["Get Points", "/points"],
        ["Transactions", "/dashboard/transactions"],
      ],
    ],
    ["Support", LifeBuoy, supportLinks],
    [
      "Legal",
      ShieldCheck,
      [
        ["All policies", "/legal"],
        ...legal.map((p) => [p.title, "/" + p.slug]),
      ],
    ],
  ] as const;
  return (
    <footer className="arcade-footer">
      <div className="wrap">
        <div className="footer-marquee">
          <Link className="footer-wordmark" to="/">
            Braincepto<span>.</span>
          </Link>
          <div className="footer-actions">
            <p>{games.length} browser puzzle games with video guides.</p>
            <Link className="primary small" to="/games">
              <Gamepad2 size={17} aria-hidden="true" /> Browse games
            </Link>
            <Link className="secondary small" to="/game-guides">
              <BookOpen size={17} aria-hidden="true" /> Watch game guides
            </Link>
          </div>
        </div>
        <nav className="footer-directory" aria-label="Arcade directory">
          {directory
            .filter(([title]) => !data?.child || title !== "Account")
            .map(([title, Icon, links]) => (
              <details key={title} name="footer-directory">
                <summary>
                  <Icon size={17} aria-hidden="true" /> {title}
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <ul>
                  {links.map(([label, url]) => (
                    <li key={url}>
                      <Link to={url}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
        </nav>
        <section
          className="footer-contact"
          aria-labelledby="footer-contact-heading"
        >
          <div>
            <h2 id="footer-contact-heading">Company and support</h2>
            <BusinessContact />
          </div>
          <Link className="secondary small" to="/contact">
            <LifeBuoy size={17} aria-hidden="true" /> Contact support
          </Link>
        </section>
        <div className="footer-bottom">
          <div className="footer-merchant">
            <span>© {new Date().getFullYear()} Braincepto</span>
            <button
              type="button"
              className="footer-cookie-settings"
              onClick={showCookieSettings}
            >
              Cookie settings
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
export function Card({ game, cover = false }: { game: Game; cover?: boolean }) {
  const { data } = useMe(),
    client = useQueryClient();
  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => api<{ game: string }[]>("/users/me/favorites"),
    enabled: !!data?.user,
  });
  const [error, setError] = useState("");
  const liked = favorites.data?.some((f) => f.game === game.slug);
  const gamePath = "/games/" + game.slug;
  const favorite = data?.user && (
    <button
      className="favorite"
      aria-label={(liked ? "Remove " : "Favorite ") + game.title}
      aria-pressed={!!liked}
      onClick={async () => {
        try {
          setError("");
          await (liked
            ? api("/users/me/favorites/" + game.slug, "DELETE")
            : api("/users/me/favorites", "POST", { game: game.slug }));
          await client.invalidateQueries({ queryKey: ["favorites"] });
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <Heart size={17} fill={liked ? "currentColor" : "none"} />
    </button>
  );
  if (cover) {
    return (
      <article className="cover-tile">
        <Link
          className="cover-tile-link"
          to={gamePath}
          aria-label={"Open " + game.title}
        >
          <GameArt game={game} />
          <span className="cover-tile-play" aria-hidden="true">
            <Play size={23} fill="currentColor" />
          </span>
          <div className="cover-tile-title">
            <span>{game.category}</span>
            <h3>{game.title}</h3>
          </div>
        </Link>
        {favorite}
        {error && (
          <p className="cover-tile-error" role="alert">
            {error}
          </p>
        )}
      </article>
    );
  }
  return (
    <article className="card">
      <div className="card-image">
        <Link to={gamePath} aria-label={"Open " + game.title}>
          <GameArt game={game} />
        </Link>
        {favorite}
      </div>
      <div className="card-body">
        <div className="card-category">
          <span>{game.category}</span>
          <span>Easy–Hard</span>
        </div>
        <h3>
          <Link to={gamePath}>{game.title}</Link>
        </h3>
        <p>{game.description}</p>
        <div className="card-meta">
          <span>
            <Timer size={14} /> {previewSeconds}s preview
          </span>
          <span>
            <Coins size={14} /> 25 per session
          </span>
        </div>
        {error && <p role="alert">{error}</p>}
        <Link className="card-play" to={gamePath}>
          <Play size={14} /> Play game
        </Link>
      </div>
    </article>
  );
}
export function Slider({ compact = false }: { compact?: boolean }) {
  const { amount, currency, setAmount, setCurrency } = useStore(),
    calculated = quote(amount, currency),
    points = calculated.credits.toLocaleString(),
    price = money(amount, currency);
  const config = useQuery({
    queryKey: ["pricing-config"],
    queryFn: () => api<{ available: boolean }>("/pricing/config"),
    enabled: !compact,
  });
  return (
    <section
      className={"slider-panel " + (compact ? "compact" : "")}
      aria-label="Point package calculator"
    >
      <h2>Choose a point package</h2>
      <p className="calculator-help">
        Choose a currency and set your purchase amount.
      </p>
      <div className="slider-top">
        <div className="slider-points">
          <span className="muted">Points</span>
          <strong>{points}</strong>
        </div>
        <div className="switch" aria-label="Currency">
          {currencies.map((c) => (
            <button
              key={c}
              aria-pressed={c === currency}
              onClick={() => setCurrency(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <label className="sr-only" htmlFor="purchase-amount">
        Purchase amount
      </label>
      <input
        id="purchase-amount"
        type="range"
        min={pricing.min}
        max={pricing.max}
        step={pricing.step}
        value={amount}
        onChange={(e) => setAmount(Number(e.target.value))}
        aria-valuetext={`${points} points for ${price}`}
      />
      <div className="range-labels">
        <span>{money(pricing.min, currency)}</span>
        <span>{money(pricing.max, currency)}</span>
      </div>
      <div className="price-stats" aria-live="polite">
        <div>
          <Coins size={20} />
          <strong>{price}</strong>
          <span>Purchase price</span>
        </div>
        <div>
          <Play size={20} />
          <strong>{calculated.sessions.toLocaleString()}</strong>
          <span>Paid game sessions</span>
        </div>
      </div>
      <p className="calculator-help">
        1 {currency} adds 100 Points. Each paid attempt uses {creditsPerGame}{" "}
        points.
      </p>
      {!compact && config.data?.available === false ? (
        <p className="checkout-unavailable" role="status">
          Point purchases are currently unavailable.
        </p>
      ) : (
        <Link
          className="primary"
          to={
            compact
              ? "/points"
              : "/checkout?amount=" + amount + "&currency=" + currency
          }
        >
          {compact ? "View pricing and purchase steps" : "Continue to checkout"}
        </Link>
      )}
    </section>
  );
}
export const faqs = [
  [
    "How does a complimentary preview work?",
    `Start an eligible game to try up to ${previewSeconds} seconds of play. The timer starts when you begin the game and stops when you pause. When time is up, you can return to the catalogue or choose to continue if you’re eligible.`,
  ],
  [
    "What are points?",
    "You can purchase points to use for Braincepto game sessions. You spend 25 points by confirming a paid attempt from the game screen. Each paid attempt lasts up to 10 minutes.",
  ],
  [
    "Can I choose how many points to buy?",
    "Use the calculator to choose 5 to 500 USD or EUR in increments of 5. Each currency unit adds 100 Points to the same Point Box. For example, $5 or €5 adds 500 points, enough for 20 paid attempts.",
  ],
  [
    "How do purchases and receipts work?",
    "Purchases require a verified adult account with purchases enabled. Review your quote, confirm your password, and approve the checkout. After payment is confirmed, the Point Box shows the points and Transactions shows the receipt.",
  ],
  [
    "Will I be charged automatically?",
    "Point purchases are one-time. Continuing a game requires a separate confirmation to use points already in your Point Box. You choose when to buy more.",
  ],
  [
    "Can younger players use Braincepto?",
    "A parent or guardian can create and manage a child profile. A child profile cannot purchase Points.",
  ],
  [
    "Do I need to download anything?",
    "The games run in your browser on desktop, tablet, and mobile.",
  ],
];
export function Faq() {
  return (
    <div className="faq">
      {faqs.map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <ChevronDown size={18} />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
const homeFeaturedGames = featured.slice(0, 5);
const homeMoreGames = games
  .filter((game) => !homeFeaturedGames.includes(game))
  .slice(0, 10);
const showcaseGames = categories.map((category) =>
  games.find((game) => game.category === category)!,
);

function GameShowcase() {
  const [selected, setSelected] = useState(showcaseGames[0]);

  return (
    <section
      className="wrap section home-section"
      aria-labelledby="showcase-title"
    >
      <div className="section-heading">
        <div>
          <h2 id="showcase-title">Games in action</h2>
          <p>Watch how a puzzle is played before you try it.</p>
        </div>
        <Link className="secondary small" to="/game-guides">
          All {games.length} video guides{" "}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="game-showcase">
        <div className="showcase-screen" id="showcase-screen">
          <GameTutorialVideo game={selected} preload="none" />
        </div>
        <div className="showcase-controls">
          <div
            className="showcase-options"
            role="group"
            aria-label="Choose a game video"
          >
            {showcaseGames.map((game) => (
              <button
                key={game.slug}
                type="button"
                aria-pressed={game === selected}
                aria-controls="showcase-screen"
                onClick={() => setSelected(game)}
              >
                <Play size={16} aria-hidden="true" />
                <strong>{game.title}</strong>
                <span>{game.category}</span>
              </button>
            ))}
          </div>
          <div className="showcase-caption" aria-live="polite">
            <p>{selected.description}</p>
            <Link className="text-link" to={"/game-guides/" + selected.slug}>
              Read the rules for {selected.title}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Home() {
  const { data } = useMe();
  const [coverFailed, setCoverFailed] = useState(false);
  const today = dailyGame();
  return (
    <>
      <section className="wrap hero" aria-labelledby="arcade-title">
        <div className="cover-visual" aria-hidden="true">
          {coverFailed ? (
            <HeroArt />
          ) : (
            <img
              src="/art/braincepto-arcade.webp"
              alt=""
              width="1280"
              height="720"
              fetchPriority="high"
              onError={() => setCoverFailed(true)}
            />
          )}
        </div>
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">
              <Gamepad2 size={18} aria-hidden="true" /> Braincepto Arcade
            </p>
            <h1 id="arcade-title">
              Get delightfully <span>stuck.</span>
            </h1>
            <p className="hero-description">
              {games.length} original puzzle games. Try an eligible game for{" "}
              {previewSeconds} seconds before spending any points.
            </p>
            <div className="actions">
              <Link className="primary" to="/games">
                <Play size={17} aria-hidden="true" /> Explore Games
              </Link>
              <a className="secondary" href="#guided-tour">
                Take the tour
              </a>
            </div>
          </div>
          <aside className="cover-feature" aria-label="Daily challenge">
            <div>
              <p className="eyebrow">
                <Target size={16} aria-hidden="true" /> Daily challenge
              </p>
              <strong>{today.title}</strong>
            </div>
            <Link className="primary small" to={"/games/" + today.slug}>
              Play today
            </Link>
          </aside>
        </div>
      </section>
      <section
        className="wrap category-gallery"
        aria-labelledby="category-title"
      >
        <h2 id="category-title">Explore by category</h2>
        <nav className="category-grid" aria-label="Game categories">
          {categories.map((category, index) => {
            const Icon = sectionIcons[index];
            const count = games.filter(
              (game) => game.category === category,
            ).length;
            return (
              <Link
                className="category-tile"
                key={category}
                to={"/games?category=" + category}
              >
                <span className="category-art" aria-hidden="true">
                  <Icon />
                </span>
                <span className="category-label">
                  <strong>{category}</strong>
                  <span>{count} games</span>
                </span>
                <ArrowUpRight
                  className="category-arrow"
                  size={17}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </nav>
      </section>
      <section
        className="wrap section home-section"
        aria-labelledby="featured-title"
      >
        <div className="section-heading">
          <div>
            <h2 id="featured-title">Featured games</h2>
            <p>
              Start with one of these challenges or browse the full catalogue.
            </p>
          </div>
          <Link className="secondary small" to="/games">
            View all games
          </Link>
        </div>
        <div className="cards home-collection">
          {homeFeaturedGames.map((game) => (
            <Card key={game.slug} game={game} />
          ))}
        </div>
      </section>
      <section
        className="wrap section home-section more-games"
        aria-labelledby="more-games-title"
      >
        <div className="section-heading">
          <h2 id="more-games-title">More games</h2>
          <Link className="secondary small" to="/games">
            Browse all {games.length} games{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="cards">
          {homeMoreGames.map((game) => (
            <Card key={game.slug} game={game} cover />
          ))}
        </div>
      </section>
      <section
        className="wrap section home-section"
        id="guided-tour"
        aria-labelledby="tour-title"
      >
        <div className="section-heading">
          <div>
            <h2 id="tour-title">How Braincepto works</h2>
            <p>
              Follow a first visit from choosing a game to reviewing your
              progress.
            </p>
          </div>
        </div>
        <GuidedTour child={Boolean(data?.child)} />
      </section>
      <GameShowcase />
      {!data?.child && (
        <section
          className="wrap section home-section split pricing-intro"
          aria-labelledby="home-pricing"
        >
          <div>
            <h2 id="home-pricing">Points for every Braincepto game</h2>
            <p className="lead">
              Purchase points in USD or EUR and use them across the Braincepto
              catalogue. You choose the amount to add and confirm each game
              deduction separately.
            </p>
            <p className="pricing-example">
              For example, $5 or €5 adds 500 points, which covers 20 paid
              attempts at 25 points each.
            </p>
            <Link className="text-link" to="/points">
              Learn about pricing and checkout
            </Link>
          </div>
          <Slider compact />
        </section>
      )}
      <section className="wrap section home-section">
        <h2>Frequently asked questions</h2>
        <Faq />
      </section>
    </>
  );
}
function Catalogue() {
  const [params, setParams] = useSearchParams(),
    search = params.get("q") ?? "",
    category = params.get("category") ?? "",
    sort = params.get("sort") ?? "featured";
  const { data } = useMe();
  const fav = useQuery({
    queryKey: ["favorites"],
    queryFn: () => api<{ game: string }[]>("/users/me/favorites"),
    enabled: !!data?.user,
  });
  const recent = useQuery({
    queryKey: ["recent"],
    queryFn: () => api<{ game: string }[]>("/users/me/history"),
    enabled: !!data?.user,
  });
  const popular = useQuery({
    queryKey: ["popular"],
    queryFn: () => api<Record<string, number>>("/games/popularity"),
    enabled: sort === "popular",
  });
  const view = params.get("view") ?? "all",
    difficulty = params.get("difficulty") ?? "";
  const update = (key: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  const order = games
    .filter(
      (g) =>
        (!category || g.category === category) &&
        [g.title, g.description]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (view === "featured"
          ? featured.includes(g)
          : view === "favorite"
            ? fav.data?.some((f) => f.game === g.slug)
            : view === "recent"
              ? recent.data?.some((f) => f.game === g.slug)
              : true),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : sort === "popular"
          ? (popular.data?.[b.slug] ?? 0) - (popular.data?.[a.slug] ?? 0)
          : a.index - b.index,
    );
  return (
    <section className="wrap section page">
      <div className="catalogue-heading">
        <div>
          <h1>All games</h1>
          <p className="lead">
            Explore 25 challenges for memory, logic, numbers, perception and
            precision.
          </p>
        </div>
        <Link className="secondary" to="/game-guides">
          Find a game guide
        </Link>
      </div>
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input
            placeholder="Search games"
            aria-label="Search games"
            value={search}
            onChange={(e) => update("q", e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select
            value={category}
            onChange={(e) => update("category", e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Difficulty</span>
          <select
            value={difficulty}
            onChange={(e) => update("difficulty", e.target.value)}
          >
            <option value="">All difficulties</option>
            {["Easy", "Medium", "Hard"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Collection</span>
          <select value={view} onChange={(e) => update("view", e.target.value)}>
            <option value="all">All games</option>
            <option value="featured">Featured</option>
            {data?.user && (
              <>
                <option value="favorite">Favorites</option>
                <option value="recent">Recently played</option>
              </>
            )}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select value={sort} onChange={(e) => update("sort", e.target.value)}>
            <option value="featured">Catalogue order</option>
            <option value="name">Name A–Z</option>
            <option value="popular">Popularity</option>
          </select>
        </label>
        <button className="secondary small" onClick={() => setParams({})}>
          Clear filters
        </button>
      </div>
      <p className="muted" role="status">
        {order.length} games
        {difficulty && " · All games support " + difficulty + " mode"}
      </p>
      <div className="cards">
        {order.map((g) => (
          <Card key={g.slug} game={g} cover />
        ))}
      </div>
      {!order.length && <p>No games match these filters.</p>}
    </section>
  );
}
function GameRoute() {
  const { slug } = useParams();
  const game = games.find((g) => g.slug === slug);
  return game ? (
    <PlayPage key={slug} game={game} />
  ) : (
    <Navigate to="/404" replace />
  );
}
function Points() {
  const { data } = useMe();
  if (data?.child) return <Navigate to="/access-denied" replace />;

  return (
    <div className="wrap section page pricing-page">
      <section className="pricing-intro split" aria-labelledby="pricing-title">
        <div>
          <p className="eyebrow">
            <Coins size={17} aria-hidden="true" /> Point Packages
          </p>
          <h1 id="pricing-title">Get Points</h1>
          <p className="lead">
            Choose a point package in USD or EUR to use in any Braincepto game.
          </p>
          <dl className="point-rules">
            <div>
              <dt>Conversion rate</dt>
              <dd>1 USD or 1 EUR adds 100 points</dd>
            </div>
            <div>
              <dt>Paid attempt</dt>
              <dd>{creditsPerGame} points for up to 10 minutes</dd>
            </div>
            <div>
              <dt>Purchase range</dt>
              <dd>5–500 USD or EUR, in increments of 5</dd>
            </div>
          </dl>
        </div>
        <Slider />
      </section>
      <section
        className="section purchase-guide"
        aria-labelledby="purchase-guide-title"
      >
        <div className="section-heading">
          <div>
            <h2 id="purchase-guide-title">How checkout works</h2>
            <p>From choosing an amount to finding your receipt.</p>
          </div>
        </div>
        <ol className="purchase-steps">
          <li>
            <h3>Prepare your account</h3>
            <p>
              Sign in with a verified adult account. Open Purchase controls in
              your dashboard and enable purchases.
            </p>
          </li>
          <li>
            <h3>Review your quote</h3>
            <p>
              Choose your currency and amount. At checkout, review the points,
              tax, and final total before confirming your password.
            </p>
          </li>
          <li>
            <h3>Check your Point Box</h3>
            <p>
              Once payment is confirmed, the points appear in your Point Box.
              Open Transactions for the receipt or use your points in a game.
            </p>
          </li>
        </ol>
        <Link className="text-link" to="/gaming-points-policy">
          Read the Gaming Points Policy
        </Link>
      </section>
      <section className="section" aria-labelledby="pricing-faq">
        <h2 id="pricing-faq">Pricing questions</h2>
        <Faq />
      </section>
    </div>
  );
}
function Challenge() {
  const g = dailyGame();
  return (
    <section className="wrap section page">
      <h1>Daily challenge</h1>
      <p className="lead">Today’s challenge is {g.title}.</p>
      <div className="cards">
        <Card game={g} />
      </div>
    </section>
  );
}
function Leaderboard() {
  const [game, setGame] = useState(games[0].slug);
  const data = useQuery({
    queryKey: ["ranking", game],
    queryFn: () =>
      api<{ name: string; score: number }[]>("/leaderboards/" + game),
  });
  return (
    <section className="wrap section page">
      <h1>Leaderboard</h1>
      <label>
        Game{" "}
        <select value={game} onChange={(e) => setGame(e.target.value)}>
          {games.map((g) => (
            <option value={g.slug} key={g.slug}>
              {g.title}
            </option>
          ))}
        </select>
      </label>
      {data.isError && <p role="alert">{data.error.message}</p>}
      {data.data?.length ? (
        <ol>
          {data.data.map((row, i) => (
            <li key={i}>
              {row.name} · {row.score}
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">
          Rankings appear when eligible players opt in and finish a paid
          attempt.
        </p>
      )}
    </section>
  );
}
function RouteEntrance({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (pathname === "/") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;
    const entrance = content.current?.animate(
      [
        { opacity: 0.78, translate: "0 6px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 240, easing: "cubic-bezier(.2,.75,.3,1)" },
    );
    const respectPreference = () => {
      if (reducedMotion.matches) entrance?.cancel();
    };
    reducedMotion.addEventListener("change", respectPreference);
    return () => {
      reducedMotion.removeEventListener("change", respectPreference);
      entrance?.cancel();
    };
  }, [pathname]);
  return <div ref={content}>{children}</div>;
}

export function App() {
  const { pathname, key } = useLocation();
  const [railOpen, setRailOpen] = useState(
    () => window.matchMedia(wideArcadeLayout).matches,
  );
  const [cookieNoticeOpen, setCookieNoticeOpen] = useState(() => {
    try {
      const choice = localStorage.getItem(cookiePreferenceKey);
      return choice !== "all" && choice !== "necessary";
    } catch {
      return true;
    }
  });

  function chooseCookies(choice: "all" | "necessary") {
    setCookieNoticeOpen(false);
    try {
      localStorage.setItem(cookiePreferenceKey, choice);
    } catch {
      // The visitor can still dismiss the notice if browser storage is blocked.
    }
  }

  function closeMobileRail() {
    if (!window.matchMedia(wideArcadeLayout).matches) setRailOpen(false);
  }

  function dismissRail() {
    setRailOpen(false);
    document.getElementById("arcade-rail-toggle")?.focus();
  }

  useEffect(() => {
    const layout = window.matchMedia(wideArcadeLayout);
    const updateRail = (event: MediaQueryListEvent) =>
      setRailOpen(event.matches);
    layout.addEventListener("change", updateRail);
    return () => layout.removeEventListener("change", updateRail);
  }, []);
  useEffect(closeMobileRail, [key]);
  useEffect(() => {
    if (!railOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !window.matchMedia(wideArcadeLayout).matches
      )
        dismissRail();
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [railOpen]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <Header
        railOpen={railOpen}
        toggleRail={() => setRailOpen((open) => !open)}
        closeMobileRail={closeMobileRail}
      />
      <div className={railOpen ? "arcade-shell rail-open" : "arcade-shell"}>
        {railOpen && (
          <button
            className="rail-backdrop"
            type="button"
            tabIndex={-1}
            aria-label="Dismiss sidebar"
            onClick={dismissRail}
          />
        )}
        <ArcadeRail open={railOpen} />
        <div className="arcade-content">
          <main id="content">
            <Suspense
              fallback={
                <div className="wrap section" role="status">
                  Loading page…
                </div>
              }
            >
              <RouteEntrance>
                <Routes>
                  <Route index element={<Home />} />
                  <Route path="games" element={<Catalogue />} />
                  <Route path="games/:slug" element={<GameRoute />} />
                  <Route path="game-guides" element={<GuideDirectory />} />
                  <Route path="game-guides/:slug" element={<GameGuidePage />} />
                  <Route path="points" element={<Points />} />
                  {[
                    ["credits", "/points"],
                    ["pricing", "/points"],
                    ["wallet", "/dashboard/point-box"],
                    ["dashboard/wallet", "/dashboard/point-box"],
                    ["admin/credit-pricing", "/admin/point-packages"],
                    ["admin/wallets", "/admin/point-box-management"],
                    ["admin/payments", "/admin/points-transactions"],
                    ["gaming-credit-policy", "/gaming-points-policy"],
                  ].map(([path, to]) => (
                    <Route
                      key={path}
                      path={path}
                      element={<Navigate to={to} replace />}
                    />
                  ))}
                  <Route path="daily-challenge" element={<Challenge />} />
                  <Route path="leaderboard" element={<Leaderboard />} />
                  <Route path="parent-mode" element={<ParentMode />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="payment/:status" element={<PaymentResult />} />
                  <Route path="receipts/:id" element={<Receipt />} />
                  {[
                    "login",
                    "register",
                    "forgot-password",
                    "reset-password",
                    "verify-email",
                    "account-locked",
                  ].map((p) => (
                    <Route
                      key={p}
                      path={p}
                      element={<AuthPage key={p} mode={p} />}
                    />
                  ))}
                  <Route path="dashboard/*" element={<AccountPage />} />
                  <Route
                    path="admin/login"
                    element={<AuthPage mode="admin" />}
                  />
                  <Route path="admin/*" element={<AdminPage />} />
                  <Route path=":page" element={<InfoPage />} />
                  <Route path="*" element={<Navigate to="/404" replace />} />
                </Routes>
              </RouteEntrance>
            </Suspense>
          </main>
          <Footer showCookieSettings={() => setCookieNoticeOpen(true)} />
        </div>
      </div>
      {cookieNoticeOpen && <CookieNotice onChoose={chooseCookies} />}
    </>
  );
}
export function TextLink({ to, children }: { to: string; children: string }) {
  return (
    <Link className="text-link" to={to}>
      {children}
      <ArrowUpRight size={15} />
    </Link>
  );
}
