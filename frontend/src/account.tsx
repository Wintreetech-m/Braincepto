import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Link,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { games, money, pricing, quote } from "@percepto/shared";
import { api } from "./client";
import { MerchantDetails } from "./merchant";
import { Card, useMe } from "./site";
type PaymentQuote = {
  id: string;
  currency: string;
  amount: number;
  total: number;
  tax: number;
  credits: number;
  expiresAt: string;
};
type Order = {
  id: string;
  status: string;
  provider: string;
  paidAt: string | null;
  quote: PaymentQuote;
  createdAt: string;
};
type Row = {
  id?: string;
  game?: string;
  name?: string;
  status?: string;
  suspended?: boolean;
  credits?: number;
  score?: number;
  reason?: string;
  delta?: number;
  balance?: number;
  createdAt?: string;
  order?: Order;
  quote?: PaymentQuote;
  subject?: string;
  messages?: { id: string; staff: boolean; body: string }[];
  [key: string]: unknown;
};
const titles: Record<string, string> = {
  login: "Log in",
  register: "Create your account",
  "forgot-password": "Reset your password",
  "reset-password": "Choose a new password",
  "verify-email": "Verify your email",
  "account-locked": "Account access",
  admin: "Administrator login",
};
const errorMessage = (error: unknown) => (error as Error).message;
function Form({
  children,
  button,
  onSubmit,
}: {
  children?: ReactNode;
  button: string;
  onSubmit: (data: FormData) => Promise<string | void>;
}) {
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      setMessage((await onSubmit(new FormData(event.currentTarget))) ?? "");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Working…" : button}
      </button>
    </form>
  );
}
function Field({
  name,
  label,
  type = "text",
  required = true,
  value,
  min,
  max,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  value?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        minLength={min}
        maxLength={max ?? (type === "email" ? 254 : 128)}
      />
    </label>
  );
}
const str = (values: FormData, key: string) => String(values.get(key) ?? "");
export function AuthPage({ mode }: { mode: string }) {
  const [params] = useSearchParams(),
    nav = useNavigate(),
    client = useQueryClient(),
    [visible, setVisible] = useState(false);
  const credentials = ["login", "register", "admin"].includes(mode),
    reset = mode === "reset-password",
    verify = mode === "verify-email";
  const token = params.get("token") ?? "";
  const submit = async (data: FormData) => {
    const email = str(data, "email").trim(),
      password = str(data, "password");
    if (reset && password !== str(data, "confirm"))
      throw new Error("Enter the same password in both fields.");
    if (mode === "login" || mode === "admin") {
      await api("/auth/login", "POST", {
        ...(mode === "admin" && !email.includes("@")
          ? { username: email }
          : { email }),
        password,
        remember: data.has("remember"),
      });
      await client.invalidateQueries({ queryKey: ["me"] });
      const next = params.get("next");
      nav(
        mode === "admin"
          ? "/admin"
          : next?.startsWith("/") &&
              !next.startsWith("//") &&
              !next.includes("\\")
            ? next
            : "/dashboard",
        { replace: true },
      );
      return;
    }
    const body =
      mode === "register"
        ? {
            email,
            password,
            name: str(data, "name"),
            adult: data.has("adult"),
            minimumAge: data.has("minimumAge"),
            accepted: data.has("accepted"),
          }
        : mode === "forgot-password"
          ? { email }
          : reset
            ? { token, password }
            : { token };
    const result = await api<{ message: string }>(
      "/auth/" + mode,
      "POST",
      body,
    );
    if (verify) await client.invalidateQueries({ queryKey: ["me"] });
    return result.message;
  };
  return (
    <section className="wrap section page narrow">
      <h1>{titles[mode]}</h1>
      <p className="lead">
        {mode === "register"
          ? "Choose a display name, email and password, then log in to play."
          : mode === "admin"
            ? "Sign in with your staff username or email and password."
            : "Manage access to your Braincepto account."}
      </p>
      {mode === "account-locked" ? (
        <Link className="primary" to="/contact">
          Contact support
        </Link>
      ) : (
        <div className="panel">
          {(reset || verify) && !token ? (
            <p role="alert">
              Open the link from your Braincepto email to continue.
            </p>
          ) : (
            <Form button={titles[mode]} onSubmit={submit}>
              {mode === "register" && (
                <Field name="name" label="Display name" min={2} />
              )}
              {(credentials || mode === "forgot-password") && (
                <Field
                  name="email"
                  label={
                    mode === "admin" ? "Username or email" : "Email address"
                  }
                  type={mode === "admin" ? "text" : "email"}
                  max={254}
                />
              )}
              {(credentials || reset) && (
                <>
                  <Field
                    name="password"
                    label="Password"
                    type={visible ? "text" : "password"}
                    min={mode === "register" || reset ? 12 : undefined}
                  />
                  <button
                    className="secondary small"
                    type="button"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? "Hide password" : "Show password"}
                  </button>
                </>
              )}
              {reset && (
                <Field
                  name="confirm"
                  label="Confirm password"
                  type={visible ? "text" : "password"}
                  min={12}
                />
              )}
              {mode === "register" && (
                <>
                  <label className="check">
                    <input name="minimumAge" type="checkbox" required /> I am at
                    least 15 and eligible to register.
                  </label>
                  <label className="check">
                    <input name="adult" type="checkbox" /> I am also 18 or older
                    and eligible to purchase points.
                  </label>
                  <label className="check">
                    <input name="accepted" type="checkbox" required /> I accept
                    the <Link to="/terms-and-conditions">Terms</Link> and
                    acknowledge the{" "}
                    <Link to="/privacy-policy">Privacy Policy</Link>.
                  </label>
                </>
              )}
              {mode === "login" && (
                <label className="check">
                  <input name="remember" type="checkbox" /> Remember me
                </label>
              )}
            </Form>
          )}
          <div className="form-links">
            {mode !== "login" && <Link to="/login">Log in</Link>}
            {mode === "login" && (
              <>
                <Link to="/forgot-password">Forgot password?</Link>
                <Link to="/register">Create account</Link>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
export function ParentMode() {
  const { data } = useMe(),
    client = useQueryClient(),
    nav = useNavigate();
  if (!data?.child) return <Navigate to="/games" replace />;
  return (
    <section className="wrap section page narrow">
      <h1>Parent access</h1>
      <div className="panel">
        <Form
          button="Switch to parent account"
          onSubmit={async (d) => {
            await api("/auth/leave-child", "POST", {
              password: str(d, "password"),
            });
            await client.invalidateQueries({ queryKey: ["me"] });
            nav("/dashboard/family");
          }}
        >
          <Field name="password" label="Parent password" type="password" />
        </Form>
      </div>
    </section>
  );
}
export function Checkout() {
  const { data, isLoading } = useMe(),
    [params] = useSearchParams(),
    [q, setQuote] = useState<PaymentQuote | null>(null);
  const amount = Number(params.get("amount")),
    currency = params.get("currency") ?? "";
  let selection;
  try {
    selection = quote(amount, currency);
  } catch {
    /* Display invalid selections below. */
  }
  if (isLoading)
    return <section className="wrap section">Loading your account…</section>;
  if (data?.child) return <Navigate to="/access-denied" replace />;
  if (!data?.user)
    return (
      <section className="wrap section page">
        <h1>Checkout</h1>
        <p className="lead">
          Sign in to get a quote. Purchases require a verified adult account
          with purchases enabled in the dashboard.
        </p>
        <Link
          className="primary"
          to={"/login?next=" + encodeURIComponent("/checkout?" + params)}
        >
          Log in
        </Link>
      </section>
    );
  return (
    <section className="wrap section page narrow">
      <h1>Review purchase</h1>
      <p className="lead">
        Review this one-time purchase and confirm the quoted total before
        opening test checkout.
      </p>
      {!selection ? (
        <Link className="primary" to="/points">
          Choose a purchase amount
        </Link>
      ) : (
        <div className="panel checkout-summary">
          <h2>Order summary</h2>
          <dl className="point-rules">
            <div>
              <dt>Points purchased</dt>
              <dd>
                {(q?.credits ?? selection.credits).toLocaleString()} points
              </dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{selection.currency}</dd>
            </div>
            <div>
              <dt>Equivalent paid attempts</dt>
              <dd>{selection.sessions.toLocaleString()}</dd>
            </div>
            {!q && (
              <div>
                <dt>Amount before tax</dt>
                <dd>{money(selection.amount, selection.currency)}</dd>
              </div>
            )}
          </dl>
          {!q ? (
            <>
              <p className="muted">
                The quote shows any tax and the final total before you confirm.
              </p>
              <Form
                button="Get checkout quote"
                onSubmit={async () =>
                  setQuote(
                    await api<PaymentQuote>("/pricing/quote", "POST", {
                      amount,
                      currency,
                    }),
                  )
                }
              />
            </>
          ) : (
            <>
              <dl className="point-rules">
                <div>
                  <dt>Base amount</dt>
                  <dd>{money(q.amount, q.currency)}</dd>
                </div>
                <div>
                  <dt>Tax</dt>
                  <dd>{money(q.tax, q.currency)}</dd>
                </div>
                <div>
                  <dt>Total</dt>
                  <dd>{money(q.total, q.currency)}</dd>
                </div>
              </dl>
              <p className="muted">
                Quote expires at {new Date(q.expiresAt).toLocaleTimeString()}.
              </p>
              <MerchantDetails />
              <p>
                Points appear in your Point Box after payment is verified.
                Review the{" "}
                <Link
                  className="text-link"
                  to="/digital-delivery-policy"
                  target="_blank"
                  rel="noopener"
                >
                  Digital Delivery Policy
                </Link>
                .
              </p>
              <Form
                button="Open test checkout"
                onSubmit={async (values) => {
                  const authorization = await api<{ id: string }>(
                    "/purchase-authorizations",
                    "POST",
                    { quoteId: q.id, password: str(values, "password") },
                  );
                  const order = await api<{ url: string }>(
                    "/payments/checkout",
                    "POST",
                    {
                      quoteId: q.id,
                      authorizationId: authorization.id,
                      accepted: values.has("accepted"),
                    },
                  );
                  window.location.assign(order.url);
                }}
              >
                <Field
                  name="password"
                  label="Confirm your password"
                  type="password"
                />
                <label className="check">
                  <input name="accepted" type="checkbox" required /> I accept
                  the{" "}
                  <Link
                    to="/terms-and-conditions"
                    target="_blank"
                    rel="noopener"
                  >
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link to="/refund-policy" target="_blank" rel="noopener">
                    Refund Policy including cancellations
                  </Link>
                  .
                </label>
              </Form>
              <button
                className="secondary small"
                onClick={() => setQuote(null)}
              >
                Refresh quote
              </button>
            </>
          )}
          <div className="inline-links">
            <Link to="/points">Change amount or currency</Link>
          </div>
        </div>
      )}
    </section>
  );
}
export function PaymentResult() {
  const { status } = useParams(),
    [params] = useSearchParams(),
    id = params.get("order") ?? "",
    nav = useNavigate(),
    client = useQueryClient();
  const result = useQuery({
    queryKey: ["order", id],
    queryFn: () => api<Order>("/payments/orders/" + id),
    enabled: !!id,
    refetchInterval: (q) =>
      q.state.data?.status === "PENDING" && q.state.data.provider !== "mock"
        ? 2500
        : false,
  });
  const row = result.data;
  const paid = row?.status === "PAID";
  useEffect(() => {
    if (paid) {
      void client.invalidateQueries({ queryKey: ["me"] });
      void client.invalidateQueries({ queryKey: ["purchase-history"] });
      void client.invalidateQueries({ queryKey: ["dashboard", "point-box"] });
    }
  }, [client, paid]);
  const state =
    row?.status ?? (status === "cancelled" ? "CANCELLED" : "PENDING");
  return (
    <section className="wrap section page narrow">
      <h1>
        {{
          PAID: "Payment confirmed",
          REFUNDED: "Payment refunded",
          FAILED: "Payment failed",
          CANCELLED: "Checkout cancelled",
          PENDING:
            status === "cancelled"
              ? "Checkout cancelled"
              : "Processing payment",
        }[state] ?? "Payment status"}
      </h1>
      {result.error && (
        <p className="error" role="alert">
          {result.error.message}
        </p>
      )}
      {row && (
        <p className="lead">
          {row.quote.credits.toLocaleString()} points ·{" "}
          {money(row.quote.total, row.quote.currency)}
        </p>
      )}
      {paid && <p>Your points are ready to use in your Point Box.</p>}
      {state === "FAILED" && <p>No points were added for this order.</p>}
      {row?.provider === "mock" &&
        row.status === "PENDING" &&
        status !== "cancelled" && (
          <div className="panel">
            <p>
              Development checkout simulation. No payment details or money are
              collected.
            </p>
            <Form
              button="Run test payment"
              onSubmit={async (d) => {
                await api("/payments/mock/" + row.id, "POST", {
                  action: str(d, "action"),
                });
                await Promise.all([
                  result.refetch(),
                  client.invalidateQueries({ queryKey: ["me"] }),
                ]);
                nav(
                  "/payment/" +
                    ({
                      approve: "success",
                      decline: "failed",
                      cancel: "cancelled",
                    }[str(d, "action")] ?? "processing") +
                    "?order=" +
                    id,
                );
              }}
            >
              <label>
                Test result
                <select name="action">
                  <option value="approve">Approve</option>
                  <option value="decline">Decline</option>
                  <option value="cancel">Cancel</option>
                </select>
              </label>
            </Form>
          </div>
        )}
      <div className="actions">
        {row?.paidAt && (
          <Link className="primary" to={"/receipts/" + row.id}>
            View receipt
          </Link>
        )}
        <Link className="secondary" to="/dashboard/point-box">
          View Point Box
        </Link>
        <Link className="secondary" to="/points">
          Get Points
        </Link>
      </div>
    </section>
  );
}
export function Receipt() {
  const { id } = useParams();
  const result = useQuery({
    queryKey: ["receipt", id],
    queryFn: () => api<Order>("/payments/receipts/" + id),
  });
  const merchant = useQuery({
    queryKey: ["merchant"],
    queryFn: () => api<Record<string, string>>("/merchant"),
  });
  const row = result.data;
  return (
    <section className="wrap section page narrow">
      <h1>Payment receipt</h1>
      {result.error && <p role="alert">{result.error.message}</p>}
      {row && (
        <article className="panel">
          <h2>{merchant.data?.name || "Braincepto"}</h2>
          {Object.values(merchant.data ?? {})
            .slice(1)
            .filter(Boolean)
            .map((v) => (
              <p key={v}>{v}</p>
            ))}
          <p>Order {row.id}</p>
          <p>
            {row.paidAt && new Date(row.paidAt).toLocaleString()} · {row.status}
          </p>
          <p>{row.quote.credits.toLocaleString()} points</p>
          <p>Base amount {money(row.quote.amount, row.quote.currency)}</p>
          <p>Tax {money(row.quote.tax, row.quote.currency)}</p>
          <p>Total {money(row.quote.total, row.quote.currency)}</p>
          <button className="secondary" onClick={() => window.print()}>
            Print receipt
          </button>
        </article>
      )}
    </section>
  );
}
const accountNav = [
  ["Overview", ""],
  ["Profile", "profile"],
  ["Point Box", "point-box"],
  ["Transactions", "transactions"],
  ["Game history", "game-history"],
  ["Favorites", "favorites"],
  ["Achievements", "achievements"],
  ["Settings", "settings"],
  ["Security", "security"],
  ["Family", "family"],
  ["Purchase controls", "purchase-controls"],
  ["Refunds", "refunds"],
  ["Support", "support"],
] as const;
const adminNav = [
  ["Overview", ""],
  ["Users & Points Management", "users"],
  ["Games", "games"],
  ["Game sessions", "game-sessions"],
  ["Point Packages", "point-packages"],
  ["Point Box Management", "point-box-management"],
  ["Points Transactions", "points-transactions"],
  ["Refunds", "refunds"],
  ["Disputes", "disputes"],
  ["Risk", "risk"],
  ["Support", "support"],
  ["Content", "content"],
  ["Legal", "legal"],
  ["Settings", "settings"],
  ["Audit logs", "audit-logs"],
  ["Reports", "reports"],
] as const;
const adminEndpoints: Record<string, string> = {
  "point-packages": "credit-pricing",
  "point-box-management": "wallets",
  "points-transactions": "payments",
};
function Shell({
  admin = false,
  section,
  children,
}: {
  admin?: boolean;
  section: string;
  children: ReactNode;
}) {
  const list = admin ? adminNav : accountNav,
    base = admin ? "/admin" : "/dashboard";
  return (
    <section className="wrap section page">
      <h1>{admin ? "Administration" : "My dashboard"}</h1>
      <p className="lead">
        {list.find(([, key]) => key === section)?.[0] ?? "Overview"}
      </p>
      <div className="dashboard">
        <nav
          className="side"
          aria-label={admin ? "Administration" : "Dashboard"}
        >
          {list.map(([label, key]) => (
            <NavLink end key={key} to={key ? base + "/" + key : base}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </section>
  );
}
function ErrorLine({ error }: { error: Error | null }) {
  return (
    error && (
      <p className="error" role="alert">
        {error.message}
      </p>
    )
  );
}
function RecordList<T extends Row>({
  rows,
  render,
}: {
  rows: T[] | undefined;
  render: (r: T) => ReactNode;
}) {
  if (!rows) return <p className="muted">Loading records…</p>;
  return rows.length ? (
    <div className="records">
      {rows.map((row, i) => (
        <article key={row.id ?? row.game ?? i}>{render(row)}</article>
      ))}
    </div>
  ) : (
    <p className="muted">No records yet.</p>
  );
}
const activityLabels: Record<string, string> = {
  PURCHASE: "Points purchase",
  GAME_SESSION: "Paid game attempt",
  REFUND: "Purchase refund",
};

function activityLabel(reason: string) {
  return (
    activityLabels[reason] ??
    reason
      .replace(/\bwallets?\b/gi, "Point Box")
      .replace(/\bcredits?\b/gi, "points")
  );
}

function PurchaseHistory({ orders }: { orders: Order[] | undefined }) {
  return (
    <RecordList
      rows={orders}
      render={(order) => (
        <>
          <div>
            <strong>{order.quote.credits.toLocaleString()} points</strong>
            <div className="muted">
              {new Date(order.paidAt ?? order.createdAt).toLocaleDateString()}
            </div>
          </div>
          <span>
            {money(order.quote.total, order.quote.currency)} · {order.status}
          </span>
          {order.paidAt ? (
            <Link className="text-link" to={"/receipts/" + order.id}>
              Receipt
            </Link>
          ) : (
            <Link
              className="text-link"
              to={"/payment/processing?order=" + order.id}
            >
              Order details
            </Link>
          )}
        </>
      )}
    />
  );
}

export function AccountPage() {
  const location = useLocation(),
    section = location.pathname.split("/")[2] ?? "",
    me = useMe(),
    client = useQueryClient(),
    nav = useNavigate();
  const user = me.data?.user;
  const endpoints: Record<string, string> = {
    "point-box": "/wallet/ledger",
    "game-history": "/users/me/history",
    favorites: "/users/me/favorites",
    achievements: "/users/me/achievements",
    family: "/family/profiles",
    "purchase-controls": "/purchase-controls",
    refunds: "/refunds",
    support: "/support/tickets",
    security: "/users/me/sessions",
  };
  const query = useQuery({
    queryKey: [
      section === "favorites" ? "favorites" : "dashboard",
      section === "favorites" ? undefined : section,
    ],
    queryFn: () =>
      api<
        | Row[]
        | {
            purchasesEnabled: boolean;
            perPurchase: number;
            dailyLimit: number;
            monthlyLimit: number;
          }
      >(endpoints[section]),
    enabled: !!user && !me.data?.child && !!endpoints[section],
  });
  const orders = useQuery({
    queryKey: ["purchase-history", user?.id],
    queryFn: () => api<Order[]>("/payments/history"),
    enabled:
      !!user &&
      !me.data?.child &&
      ["point-box", "transactions", "refunds"].includes(section),
  });
  const update = async (
    path: string,
    method: string,
    data: unknown,
    message = "Saved.",
  ) => {
    await api(path, method, data);
    await Promise.all([
      query.refetch(),
      client.invalidateQueries({ queryKey: ["me"] }),
    ]);
    return message;
  };
  if (me.isLoading)
    return <section className="wrap section">Loading account…</section>;
  if (me.data?.child) return <Navigate to="/access-denied" replace />;
  if (!user)
    return (
      <Navigate
        to={"/login?next=" + encodeURIComponent(location.pathname)}
        replace
      />
    );
  const rows = Array.isArray(query.data) ? query.data : undefined;
  const title = (slug: string | undefined) =>
    games.find((g) => g.slug === slug)?.title ?? slug;
  let content: ReactNode;
  switch (section) {
    case "":
      content = (
        <div className="panel">
          <h2>Welcome, {user.name}</h2>
          <p>Available Points · {user.credits.toLocaleString()}</p>
          {!user.verified && (
            <Form
              button="Resend verification email"
              onSubmit={async () =>
                (
                  await api<{ message: string }>(
                    "/auth/resend-verification",
                    "POST",
                    {},
                  )
                ).message
              }
            >
              <p>Verify your email to purchase points.</p>
            </Form>
          )}
          <div className="actions">
            <Link className="primary" to="/games">
              Explore games
            </Link>
            <Link className="secondary" to="/dashboard/point-box">
              My Point Box
            </Link>
          </div>
        </div>
      );
      break;
    case "profile":
      content = (
        <div className="panel">
          <p>
            {user.email} · {user.verified ? "Verified" : "Verification pending"}
          </p>
          <Form
            button="Save profile"
            onSubmit={(d) =>
              update("/users/me", "PATCH", { name: str(d, "name") })
            }
          >
            <Field name="name" label="Display name" value={user.name} />
          </Form>
        </div>
      );
      break;
    case "point-box":
      content = (
        <>
          <div className="point-box-summary">
            <section className="panel">
              <h2>Available Points</h2>
              <p className="lead">{user.credits.toLocaleString()} points</p>
            </section>
            <section className="panel">
              <h2>Point Packages</h2>
              <p>
                Choose from {quote(pricing.min, "USD").credits.toLocaleString()}{" "}
                to {quote(pricing.max, "USD").credits.toLocaleString()} points
                and see the price in USD or EUR.
              </p>
              <Link className="primary" to="/points">
                Get Points
              </Link>
            </section>
          </div>
          <section className="point-box-history">
            <h2>Purchase history</h2>
            {orders.isError ? (
              <ErrorLine error={orders.error} />
            ) : (
              <PurchaseHistory orders={orders.data} />
            )}
          </section>
          <section className="point-box-history">
            <h2>Points History</h2>
            {query.isError || (
              <RecordList
                rows={rows}
                render={(r) => (
                  <>
                    <div>
                      <strong>{r.reason && activityLabel(r.reason)}</strong>
                      {r.createdAt && (
                        <div className="muted">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <span>
                      {r.delta && r.delta > 0 ? "+" : ""}
                      {r.delta?.toLocaleString()} points ·{" "}
                      {r.balance?.toLocaleString()} after transaction
                    </span>
                  </>
                )}
              />
            )}
          </section>
        </>
      );
      break;
    case "transactions":
      content = orders.isError ? (
        <ErrorLine error={orders.error} />
      ) : (
        <PurchaseHistory orders={orders.data} />
      );
      break;
    case "game-history":
    case "achievements":
      content = (
        <RecordList
          rows={rows}
          render={(r) => (
            <>
              <Link className="text-link" to={"/games/" + r.game}>
                {title(r.game)}
              </Link>
              <span>{r.score ?? r.status ?? "Pending"}</span>
            </>
          )}
        />
      );
      break;
    case "favorites":
      content = rows?.length ? (
        <div className="cards">
          {games
            .filter((g) => rows.some((r) => r.game === g.slug))
            .map((g) => (
              <Card key={g.slug} game={g} />
            ))}
        </div>
      ) : (
        <p className="muted">
          Favorite a game from the catalogue to see it here.
        </p>
      );
      break;
    case "settings":
      content = (
        <div className="panel">
          <Form
            button="Save settings"
            onSubmit={(d) =>
              update("/users/me", "PATCH", {
                leaderboard: d.has("leaderboard"),
              })
            }
          >
            <label className="check">
              <input
                type="checkbox"
                name="leaderboard"
                defaultChecked={user.leaderboard}
              />{" "}
              Show my display name and eligible scores on public leaderboards
            </label>
          </Form>
          <Form
            button="Export account data"
            onSubmit={async () => {
              const data = await api("/users/me/data-export", "POST", {}),
                url = URL.createObjectURL(
                  new Blob([JSON.stringify(data, null, 2)], {
                    type: "application/json",
                  }),
                );
              const a = document.createElement("a");
              a.href = url;
              a.download = "braincepto-account.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
              return "Export downloaded.";
            }}
          >
            <p className="muted">
              Confirm your password in Security before exporting.
            </p>
          </Form>
        </div>
      );
      break;
    case "security":
      content = (
        <>
          <div className="panel">
            <Form
              button="Confirm password"
              onSubmit={(d) =>
                update(
                  "/auth/reauthenticate",
                  "POST",
                  { password: str(d, "password") },
                  "Password confirmed for 10 minutes.",
                )
              }
            >
              <Field name="password" label="Password" type="password" />
            </Form>
            <Form
              button="Change password"
              onSubmit={(d) =>
                update("/auth/change-password", "POST", {
                  current: str(d, "current"),
                  password: str(d, "new"),
                })
              }
            >
              <Field name="current" label="Current password" type="password" />
              <Field name="new" label="New password" type="password" min={12} />
            </Form>
          </div>
          <RecordList
            rows={rows}
            render={(r) => (
              <span>
                {new Date(String(r.createdAt)).toLocaleString()}{" "}
                {r.current ? "· Current session" : ""}
              </span>
            )}
          />
          <Form
            button="Sign out other sessions"
            onSubmit={() => update("/users/me/signout-others", "POST", {})}
          />
        </>
      );
      break;
    case "family":
      content = (
        <>
          <div className="panel">
            <Form
              button="Add child profile"
              onSubmit={(d) =>
                update("/family/profiles", "POST", { name: str(d, "name") })
              }
            >
              <Field name="name" label="Child display name" />
            </Form>
          </div>
          <RecordList
            rows={rows}
            render={(r) => (
              <>
                <strong>{r.name}</strong>
                <Form
                  button="Enter child profile"
                  onSubmit={async () => {
                    await api(
                      "/family/profiles/" + r.id + "/enter",
                      "POST",
                      {},
                    );
                    await client.invalidateQueries({ queryKey: ["me"] });
                    nav("/games");
                  }}
                />
                <Form
                  button={
                    r.paidEnabled ? "Disable paid play" : "Enable paid play"
                  }
                  onSubmit={() =>
                    update("/family/profiles/" + r.id, "PATCH", {
                      paidEnabled: !r.paidEnabled,
                    })
                  }
                />
                <Form
                  button="Remove profile"
                  onSubmit={async () => {
                    if (window.confirm("Remove this child profile?"))
                      return update("/family/profiles/" + r.id, "DELETE", {});
                  }}
                />
              </>
            )}
          />
        </>
      );
      break;
    case "purchase-controls":
      content = (
        <div className="panel">
          <p>Confirm your password in Security before changing this setting.</p>
          {query.data && !Array.isArray(query.data) && (
            <Form
              button="Save purchase controls"
              onSubmit={(d) =>
                update("/purchase-controls", "PATCH", {
                  purchasesEnabled: d.has("enabled"),
                  perPurchase: Number(d.get("perPurchase")) * 100,
                  dailyLimit: Number(d.get("dailyLimit")) * 100,
                  monthlyLimit: Number(d.get("monthlyLimit")) * 100,
                })
              }
            >
              <label className="check">
                <input
                  name="enabled"
                  type="checkbox"
                  defaultChecked={query.data.purchasesEnabled}
                />{" "}
                Allow Point purchases
              </label>
              <p className="muted">
                Test limits are shared across USD and EUR.
              </p>
              <Field
                name="perPurchase"
                label="Per-purchase limit"
                type="number"
                value={String(query.data.perPurchase / 100)}
              />
              <Field
                name="dailyLimit"
                label="Daily limit"
                type="number"
                value={String(query.data.dailyLimit / 100)}
              />
              <Field
                name="monthlyLimit"
                label="Monthly limit"
                type="number"
                value={String(query.data.monthlyLimit / 100)}
              />
            </Form>
          )}
        </div>
      );
      break;
    case "refunds":
      content = (
        <>
          <div className="panel">
            <Form
              button="Request refund"
              onSubmit={(d) =>
                update(
                  "/refunds",
                  "POST",
                  { orderId: str(d, "order"), reason: str(d, "reason") },
                  "Refund request submitted.",
                )
              }
            >
              <label>
                Paid order
                <select name="order" required>
                  <option value="">Select an order</option>
                  {orders.data
                    ?.filter(
                      (o) =>
                        o.status === "PAID" &&
                        !rows?.some((r) => r.order?.id === o.id),
                    )
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {money(o.quote.total, o.quote.currency)} ·{" "}
                        {new Date(o.createdAt).toLocaleDateString()}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Reason
                <textarea name="reason" required minLength={4} />
              </label>
            </Form>
          </div>
          <RecordList
            rows={rows}
            render={(r) => (
              <>
                <span>{r.reason}</span>
                <strong>{r.status}</strong>
              </>
            )}
          />
        </>
      );
      break;
    case "support":
      content = (
        <>
          <div className="panel">
            <Form
              button="Send support ticket"
              onSubmit={(d) =>
                update(
                  "/support/tickets",
                  "POST",
                  { subject: str(d, "subject"), body: str(d, "body") },
                  "Support ticket opened.",
                )
              }
            >
              <Field name="subject" label="Subject" />
              <label>
                Message
                <textarea name="body" required minLength={4} />
              </label>
            </Form>
          </div>
          <RecordList
            rows={rows}
            render={(r) => (
              <div>
                <strong>
                  {r.subject} · {r.status}
                </strong>
                {r.messages?.map((m) => (
                  <p key={m.id}>
                    {m.staff ? "Braincepto" : "You"}: {m.body}
                  </p>
                ))}
                {r.status === "OPEN" && (
                  <Form
                    button="Send reply"
                    onSubmit={(d) =>
                      update("/support/tickets/" + r.id + "/messages", "POST", {
                        body: str(d, "body"),
                      })
                    }
                  >
                    <label>
                      Reply
                      <textarea name="body" required minLength={4} />
                    </label>
                  </Form>
                )}
              </div>
            )}
          />
        </>
      );
      break;
    default:
      return <Navigate to="/404" replace />;
  }
  return (
    <Shell section={section}>
      <ErrorLine error={query.error} />
      {content}
    </Shell>
  );
}
const recordLabels: Record<string, string> = {
  credits: "Available Points",
  balance: "Points after transaction",
  delta: "Points change",
  min: "Minimum package (points)",
  max: "Maximum package (points)",
  step: "Package increment (points)",
  initial: "Default package (points)",
  pointsPurchased: "Points purchased",
  orderTotal: "Order total",
};

function Values({ row }: { row: Record<string, unknown> }) {
  return (
    <dl>
      {Object.entries(row)
        .filter(([, v]) => v !== null && typeof v !== "object")
        .map(([key, value]) => (
          <div key={key}>
            <dt className="muted">
              {recordLabels[key] ?? key.replace(/([A-Z])/g, " $1")}
            </dt>
            <dd>
              {key === "action" && value === "ADMIN_CREDIT_ADJUSTED"
                ? "Points adjusted"
                : key === "reason"
                  ? activityLabel(String(value))
                  : String(value)}
            </dd>
          </div>
        ))}
    </dl>
  );
}
export function AdminPage() {
  const section = useLocation().pathname.split("/")[2] ?? "",
    me = useMe(),
    user = me.data?.user;
  const [userSearch, setUserSearch] = useState("");
  const client = useQueryClient();
  const query =
    section === "users" && userSearch
      ? "?q=" + encodeURIComponent(userSearch)
      : "";
  const data = useQuery({
    queryKey: ["admin", section, query],
    queryFn: () =>
      api<Row[] | Record<string, unknown>>(
        "/admin/" +
          (adminEndpoints[section] ?? (section || "overview")) +
          query,
      ),
    enabled:
      user?.role === "ADMIN" && adminNav.some(([, key]) => key === section),
  });
  if (me.isLoading)
    return <section className="wrap section">Loading access…</section>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== "ADMIN") return <Navigate to="/access-denied" replace />;
  if (!adminNav.some(([, key]) => key === section))
    return <Navigate to="/404" replace />;
  const act = async (path: string, method: string, body: unknown) => {
    await api("/admin/" + path, method, body);
    await data.refetch();
    return "Saved.";
  };
  return (
    <Shell admin section={section}>
      <ErrorLine error={data.error} />
      {section === "users" && (
        <form
          className="form panel"
          role="search"
          aria-label="Find an account"
          onSubmit={(event) => {
            event.preventDefault();
            setUserSearch(
              str(new FormData(event.currentTarget), "user-search").trim(),
            );
          }}
        >
          <Field
            name="user-search"
            label="Search by name or email"
            type="search"
            required={false}
          />
          <button className="secondary" type="submit">
            Find users
          </button>
        </form>
      )}
      {Array.isArray(data.data) ? (
        <RecordList
          rows={data.data}
          render={(r) => (
            <>
              <Values row={r} />
              {section === "points-transactions" && r.quote && (
                <Values
                  row={{
                    pointsPurchased: r.quote.credits,
                    orderTotal: money(r.quote.total, r.quote.currency),
                  }}
                />
              )}
              {section === "users" && typeof r.credits === "number" && (
                <details>
                  <summary>Adjust points</summary>
                  <Form
                    button="Save available points"
                    onSubmit={async (d) => {
                      try {
                        await api("/admin/users/" + r.id + "/credits", "POST", {
                          balance: Number(str(d, "balance")),
                          previousBalance: r.credits,
                          reason: str(d, "reason"),
                        });
                        if (r.id === user.id)
                          await client.invalidateQueries({ queryKey: ["me"] });
                        return "Saved.";
                      } finally {
                        await data.refetch();
                      }
                    }}
                  >
                    <label>
                      New available points
                      <input
                        name="balance"
                        type="number"
                        min={0}
                        max={2147483647}
                        step={1}
                        required
                      />
                    </label>
                    <Field
                      name="reason"
                      label="Reason shown in the user's Point Box"
                      min={3}
                    />
                  </Form>
                </details>
              )}
              {section === "users" && r.id !== user.id && (
                <Form
                  button={r.suspended ? "Reactivate" : "Suspend"}
                  onSubmit={() =>
                    act("users/" + r.id, "PATCH", { suspended: !r.suspended })
                  }
                />
              )}
              {section === "refunds" &&
                ["REQUESTED", "PROCESSING"].includes(r.status ?? "") && (
                  <Form
                    button="Update refund"
                    onSubmit={(d) =>
                      act("refunds/" + r.id, "POST", {
                        action: str(d, "action"),
                      })
                    }
                  >
                    <label>
                      Decision
                      <select name="action">
                        <option value="approve">Approve or retry</option>
                        {r.status === "REQUESTED" && (
                          <option value="reject">Reject</option>
                        )}
                      </select>
                    </label>
                  </Form>
                )}
              {section === "support" && (
                <div>
                  {r.messages?.map((m) => (
                    <p key={m.id}>
                      {m.staff ? "Staff" : "Customer"}: {m.body}
                    </p>
                  ))}
                  <Form
                    button="Send staff reply"
                    onSubmit={(d) =>
                      act("support/" + r.id, "POST", {
                        body: str(d, "body"),
                        close: d.has("close"),
                      })
                    }
                  >
                    <label>
                      Reply
                      <textarea name="body" required />
                    </label>
                    <label className="check">
                      <input name="close" type="checkbox" /> Close ticket
                    </label>
                  </Form>
                </div>
              )}
            </>
          )}
        />
      ) : data.data ? (
        <div className="panel">
          <Values row={data.data} />
        </div>
      ) : (
        !data.error && <p>Loading records…</p>
      )}
    </Shell>
  );
}
