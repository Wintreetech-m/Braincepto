import {
  creditsPerGame,
  games,
  paidMs,
  previewSeconds,
} from "@percepto/shared";

const paidMinutes = paidMs / 60_000;

export const legal = [
  {
    slug: "terms-and-conditions",
    title: "Terms and Conditions",
    summary: "Accounts, gameplay, and the terms of a purchase.",
    parts: [
      [
        "What Braincepto provides",
        `Braincepto offers ${games.length} browser-based puzzle games and video guides. An eligible preview gives you ${previewSeconds} seconds of play. A paid attempt costs ${creditsPerGame} Gaming Credits and lasts up to ${paidMinutes} minutes.`,
      ],
      [
        "Accounts and family profiles",
        "Keep your account credentials private and provide accurate information. Adults can manage separate profiles for younger players. Purchases require an eligible adult account with purchase controls enabled.",
      ],
      [
        "One-time purchases",
        "Before you confirm, review the number of credits, the currency, the final price and any applicable tax. Each order is a one-time purchase. Test checkout simulates a payment. Real-money card payments are currently unavailable.",
      ],
      [
        "Using the arcade",
        "Play for personal entertainment and follow the Acceptable Use Policy. Contact support if an error affects your account, credits or access to a game.",
      ],
      [
        "Your consumer rights",
        "These terms do not limit any rights that applicable consumer law gives you. See the Refund and Cancellation Policy for how to request a review.",
      ],
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    summary:
      "What information Braincepto handles and how to make a privacy request.",
    parts: [
      [
        "Information we handle",
        "Account information includes your name, email address and sign-in records. We also keep game activity, scores, credit balances, order and refund records, support messages and settings you choose. We store a password hash to verify sign-ins.",
      ],
      [
        "Why we use it",
        "We use this information to run accounts and games, secure sessions, maintain your wallet, administer purchase controls and respond to support requests. If you opt in to a leaderboard, your display name and qualifying score can appear publicly.",
      ],
      [
        "Service providers and payments",
        "Hosting, database and email providers help operate the service. When hosted checkout is used, the payment provider handles card entry. Braincepto keeps order details and provider references for fulfillment, support and refunds. Please keep card numbers, security codes and passwords out of support messages.",
      ],
      [
        "Retention and requests",
        "We keep information as needed to provide the service, manage account and payment records, and meet applicable obligations. Contact support to request access, correction or deletion, or to ask about retention. We may verify that the request comes from the relevant account holder or parent.",
      ],
    ],
  },
  {
    slug: "refund-policy",
    title: "Refund and Cancellation Policy",
    summary: "Cancel checkout or request a review of a completed order.",
    parts: [
      [
        "Cancel before payment",
        "You can leave checkout before approving a payment. Check Transactions if you are unsure whether an order completed before you try again.",
      ],
      [
        "Request a refund review",
        "For a completed order, open Dashboard → Refunds and select the order. Include the order reference and what went wrong. If you cannot open the dashboard, contact support. Please report issues such as a duplicate charge or credits that did not arrive.",
      ],
      [
        "How refunds are handled",
        "We review the order, credit activity and the reason for the request. The standard refund process requires enough credits in your wallet to reverse the purchase. Contact support if some credits have been spent. If a card refund is approved, it goes through the payment provider to the original payment method in the original purchase currency. Your provider or issuer determines when it appears on your statement.",
      ],
      [
        "Consumer rights and test orders",
        "Your applicable consumer rights still apply. A refund for a test order updates the test balance and does not transfer money.",
      ],
    ],
  },
  {
    slug: "digital-delivery-policy",
    title: "Digital Delivery Policy",
    summary: "When credits arrive and where to find your order record.",
    parts: [
      [
        "What you receive",
        "Gaming Credits are delivered to the Braincepto account that placed the order. Delivery is digital, in a single wallet credit for each confirmed order.",
      ],
      [
        "When the credits arrive",
        "Credits are added after Braincepto receives and verifies payment confirmation. If the order is still pending, check Transactions for its current status. When it shows as paid, check Wallet for the balance and Transactions for the receipt.",
      ],
      [
        "If delivery is delayed",
        "If the order shows as paid but the credits are missing, send support the order reference and the amount and currency shown in Transactions so we can investigate.",
      ],
    ],
  },
  {
    slug: "payment-policy",
    title: "Payments and Billing Policy",
    summary: "Checkout totals, currencies, receipts and payment support.",
    parts: [
      [
        "Checkout availability",
        "Real-money card payments are currently unavailable. Where test checkout is available, approval adds test credits only.",
      ],
      [
        "Currency and total",
        "Choose USD or EUR when requesting a quote. Before you confirm, the order summary shows the credit amount, the selected currency, the base price, any applicable tax and the final total. The quote also shows its expiry time.",
      ],
      [
        "Payment confirmation and records",
        "When a hosted payment provider is used, enter card details only on that provider’s checkout page. Review the merchant details and refund policy before confirming. You can find completed orders and receipts in Transactions.",
      ],
      [
        "Questions about an order",
        "Contact Braincepto support with the order reference for help with a pending order, a duplicate charge, cancellation or a refund. Keep full card numbers and security codes out of support messages.",
      ],
    ],
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    summary: "Essential cookies, local storage and your browser choice.",
    parts: [
      [
        "Essential cookies",
        "Braincepto uses cookies to secure requests, keep you signed in and manage eligibility for guest game previews. The guest cookie is set when a guest game is started and lasts up to 30 days.",
      ],
      [
        "Browser storage",
        "Session storage helps reopen a game after an interruption. Local storage remembers your cookie choice in this browser.",
      ],
      [
        "Your cookie choice",
        "Braincepto currently uses no optional tracking cookies. Choose Accept all or Reject optional in the notice. You can reopen it from Cookie settings in the footer. Blocking essential cookies in your browser may interrupt sign-in and gameplay.",
      ],
    ],
  },
  {
    slug: "gaming-credit-policy",
    title: "Gaming Credit Policy",
    summary: "How credits are added, spent and adjusted.",
    parts: [
      [
        "Your wallet",
        "Gaming Credits are used for gameplay in Braincepto. They cannot be transferred, resold or withdrawn as cash. Purchases in USD or EUR add credits to the same wallet at a rate of 100 Gaming Credits per currency unit.",
      ],
      [
        "Spending credits",
        `A paid game attempt costs ${creditsPerGame} credits and lasts up to ${paidMinutes} minutes. The game screen asks you to confirm the credit deduction. View your balance and credit movements in Wallet.`,
      ],
      [
        "Order adjustments",
        "An approved refund adjusts the wallet. If a balance or transaction looks wrong, send support the order reference and a description of the issue.",
      ],
    ],
  },
  {
    slug: "parental-consent-policy",
    title: "Parental Consent Policy",
    summary: "Family profiles, adult controls and parent requests.",
    parts: [
      [
        "Set up family play",
        "An adult creates and manages profiles for younger players through the adult account. Use a display name and keep the adult password private. The account holder can switch back to parent mode using their password.",
      ],
      [
        "Manage spending",
        "Purchases require an eligible adult account. Child mode blocks checkout. The adult account holder controls spending settings and can authorize paid gameplay where the app allows it.",
      ],
      [
        "Questions about a child profile",
        "Parents or guardians can contact support for help with profile information or an activity or privacy request. We may ask you to verify your authority over the account.",
      ],
    ],
  },
  {
    slug: "acceptable-use-policy",
    title: "Acceptable Use Policy",
    summary: "Fair play, account safety and conduct.",
    parts: [
      [
        "Respect other players",
        "Use your own account, choose an appropriate display name, and keep messages respectful. Harassment, impersonation and unauthorized account access are prohibited.",
      ],
      [
        "Play fairly",
        "Keep scores, wallet records and checkout activity accurate. Attempts to manipulate results or interfere with the service can lead to account restrictions. Send support the details if you discover a problem.",
      ],
    ],
  },
  {
    slug: "accessibility",
    title: "Accessibility Statement",
    summary: "Accessibility features and how to report a barrier.",
    parts: [
      [
        "Using the site",
        "Braincepto supports keyboard navigation in menus and forms, reduced-motion settings and responsive layouts. Some puzzles rely on identifying shapes or positions. Color Sense includes a pattern mode.",
      ],
      [
        "Get help",
        "If a page, game or checkout step is difficult to use, contact support with the page or game name, your device and how you navigate. Tell us where you got stuck so we can investigate.",
      ],
    ],
  },
  {
    slug: "disclaimer",
    title: "Disclaimer",
    summary: "What game scores and demo results represent.",
    parts: [
      [
        "Scores are for entertainment",
        "Braincepto is a puzzle arcade. Scores are intended for play and personal progress. They do not measure clinical health, intelligence or fitness for an activity. Gameplay awards no cash prizes.",
      ],
      [
        "Test checkout",
        "Test prices, payments and receipts are for evaluating the purchase flow. Test orders do not charge a payment method or transfer real money.",
      ],
    ],
  },
] as const;
