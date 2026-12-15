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
        `Braincepto offers ${games.length} browser-based puzzle games and video guides. An eligible preview gives you ${previewSeconds} seconds of play. A paid attempt costs ${creditsPerGame} points and lasts up to ${paidMinutes} minutes.`,
      ],
      [
        "Accounts and family profiles",
        "You must be at least 15 to create your own account. Keep your credentials private, use an email address you can access and contact support if someone uses your account without permission. An adult can set up and manage profiles for younger players. Buying points requires a verified adult account with purchase controls enabled.",
      ],
      [
        "One-time purchases",
        "Before you confirm, review the number of points, the currency, the final price and any applicable tax. Each order is a one-time purchase. Test checkout simulates a payment. Real-money card payments are currently unavailable.",
      ],
      [
        "Using the arcade",
        "Play for personal entertainment and follow the Acceptable Use Policy. Contact support if an error affects your account, points or access to a game.",
      ],
      [
        "Technical requirements and interruption",
        "You need a supported web browser, an internet connection and essential cookies for sign-in and saved gameplay. Game controls and supported input methods vary by puzzle. If a connection problem interrupts a paid attempt, reopen the game to check its state and contact support if you were charged for an attempt you could not use.",
      ],
      [
        "Changes to games and terms",
        "Braincepto may update games, features or pricing. Review the price and terms shown before confirming an order. If a change affects a completed order or paid access, contact support about the order and the remedies available to you.",
      ],
      [
        "Your consumer rights",
        "Mandatory consumer protections that apply where you live continue to apply. If a charge or digital feature does not match what was agreed, contact Braincepto first. If the issue remains unresolved and your claim is eligible, you can apply to Estonia’s Consumer Disputes Committee.",
        {
          label: "Consumer Disputes Committee guidance",
          href: "https://www.ttja.ee/en/submission-statement",
        },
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
        "Who controls your information",
        "The company listed above operates Braincepto and is the controller for the personal data described in this policy. Use the contact details above for privacy requests and questions.",
      ],
      [
        "Information we handle",
        "When you register, we receive your display name, email address, age eligibility declarations and acceptance of the policies. We store a password hash for sign-in. We keep sign-in sessions, game progress and scores, child profile names you provide, Point Box and order records, refund requests, preferences and support messages. Requests also generate technical information such as cookie identifiers and request logs.",
      ],
      [
        "Why we use it and our legal bases",
        "We use information necessary to provide your account, games, Point Box and orders to perform our agreement with you. We rely on legitimate interests to secure the service, prevent misuse and investigate faults. We keep records as required by applicable accounting, consumer protection and other legal obligations. If you opt in to a leaderboard, your display name and qualifying score can appear publicly. You can turn off leaderboard participation in your account settings.",
      ],
      [
        "Service providers and payments",
        "Hosting, database and email providers help deliver the service. When hosted checkout is used, the payment provider handles card entry. Braincepto keeps order details and payment references for fulfillment, support and refunds. Where an authorized provider processes personal data outside the European Economic Area, an applicable transfer safeguard is required. Contact us for information about the safeguards for a particular transfer.",
      ],
      [
        "How long we keep records",
        "We use the life of an account and the need to operate the service to determine how long to keep account and gameplay information. For payment, refund and support records, retention also depends on accounting requirements, disputes, and applicable legal obligations. Sign-in sessions and account email links expire. You can ask us about the retention period for a specific record.",
      ],
      [
        "Your privacy rights",
        "Depending on the circumstances, you can request access, correction, deletion, restriction or a portable copy of your data, object to certain processing, or withdraw consent where we rely on it. Use your account’s data export option where available, or contact support. We may ask you to confirm your identity or authority over a child’s profile. You can also complain to your local data protection authority or to Estonia’s Data Protection Inspectorate.",
        {
          label: "Estonian Data Protection Inspectorate",
          href: "https://www.aki.ee/en/guidelines-legislation/how-can-we-help-foreign-persons-and-authorities",
        },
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
        "For a completed order, open Dashboard → Refunds and select the order. Include the order reference, the date, the problem and the outcome you want. If you cannot open the dashboard, send an email to the support address above from the address you used for the order.",
      ],
      [
        "How refunds are handled",
        "We review the order, Point Box activity and the reason for your request. For a routine reversal, enough points must remain in your Point Box to reverse the purchase. If points have been spent, contact support so we can review your request and any statutory remedy. An approved card refund goes to the original method in the original currency. Your payment provider determines when the refund appears on your statement.",
      ],
      [
        "Statutory withdrawal",
        "Where a statutory right of withdrawal applies to your online purchase, the usual EU withdrawal period is 14 days from the day the digital contract is concluded. To exercise that right, send a clear statement before the deadline using the email or postal address above. For example, write “I am withdrawing from my purchase of points” and include your name, order reference and purchase date. Exceptions for early delivery of digital content apply only when the legal conditions are met.",
        {
          label: "Estonian Law of Obligations Act",
          href: "https://www.riigiteataja.ee/en/eli/ee/506112013011/consolide/current",
        },
      ],
      [
        "Missing delivery, errors and unresolved complaints",
        "Contact support if points were charged twice, failed to arrive, or could not be used because the service did not work as agreed. Statutory rights to a remedy continue to apply. If a written complaint does not resolve an eligible dispute, you can contact Estonia’s Consumer Disputes Committee.",
        {
          label: "Submit a consumer dispute",
          href: "https://www.ttja.ee/en/submission-statement",
        },
      ],
      [
        "Test order refunds",
        "A test refund updates the test Point Box and order record. Test checkout does not charge a payment method or transfer money.",
      ],
    ],
  },
  {
    slug: "digital-delivery-policy",
    title: "Digital Delivery Policy",
    summary: "When points arrive and where to find your order record.",
    parts: [
      [
        "What you receive",
        "Points are delivered to the Braincepto account that placed the order. Delivery is digital, with one entry in Points History for each confirmed order.",
      ],
      [
        "When the points arrive",
        "Points are added after Braincepto receives and verifies payment confirmation. If the order is still pending, check Transactions for its current status. When it shows as paid, check Point Box for available points and Transactions for the receipt.",
      ],
      [
        "If delivery is delayed",
        "If an order shows as paid but the points are missing, send support the order reference and the amount and currency shown in Transactions. Keep the receipt if you have one. If a delivery problem cannot be resolved, see the Refund and Cancellation Policy for next steps and the remedies that may apply.",
      ],
      [
        "Access after delivery",
        "Sign in to the account that placed the order and open Point Box to see your available points. Points are available online and can be used to confirm game attempts from that account. The order does not include a shipment, a downloadable license key or access to another account.",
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
        "Real-money card payments are currently unavailable. Where test checkout is available, approval adds test points only.",
      ],
      [
        "Currency and total",
        "Choose USD or EUR when requesting a quote. Before you confirm, the order summary shows the number of points, the selected currency, the base price, any applicable tax and the final total. The quote also shows its expiry time.",
      ],
      [
        "Purchase authorization",
        "Checkout requires a verified adult account with purchases enabled. Purchase controls apply per order and over time. You confirm your password and the applicable purchase terms when authorizing checkout. Each completed order is a separate purchase with no recurring billing or automatic reload.",
      ],
      [
        "Payment confirmation and records",
        "When a hosted payment provider is used, enter card details only on that provider’s checkout page. Review the merchant details and refund policy before confirming. You can find completed orders and receipts in Transactions.",
      ],
      [
        "Questions about an order",
        "Check Transactions before retrying an order that appears pending. If you need help with a decline, duplicate charge, cancellation or refund, contact Braincepto with the order reference. Keep full card numbers, passwords and security codes out of support messages.",
      ],
    ],
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    summary: "Essential cookies, local storage and your browser choice.",
    parts: [
      [
        "Sign-in and security cookies",
        "The percepto_auth cookie keeps you signed in. A regular sign-in uses a browser session cookie and expires on the server after one day. Choosing Remember me keeps the cookie for up to 30 days. The percepto_csrf session cookie helps confirm that requests changing your account or game came from your browser.",
      ],
      [
        "Guest preview cookie",
        "The percepto_guest cookie stores a guest identifier so Braincepto can manage preview eligibility in your browser. It can be set when you start a game or access a saved game session and lasts up to 30 days.",
      ],
      [
        "Browser storage",
        "Session storage keeps game session references for reopening an attempt in the same tab. Local storage remembers your cookie choice in this browser until you remove the stored preference. Your Point Box and order history are stored with your account.",
      ],
      [
        "Your cookie choice",
        "Braincepto currently uses no optional tracking cookies. You can reopen the notice from Cookie settings in the footer. Your browser settings let you remove cookies and site storage. Blocking essential cookies may prevent sign-in, saved game access or guest previews. See the Privacy Policy for your personal data rights.",
      ],
    ],
  },
  {
    slug: "gaming-points-policy",
    title: "Gaming Points Policy",
    summary: "How points are added, spent and adjusted.",
    parts: [
      [
        "Your Point Box",
        "Points are used for gameplay in Braincepto. They cannot be transferred, resold or withdrawn as cash. Purchases in USD or EUR add points to the same Point Box at a rate of 100 points per currency unit.",
      ],
      [
        "Spending points",
        `A paid game attempt costs ${creditsPerGame} points and lasts up to ${paidMinutes} minutes. The game screen asks you to confirm the deduction before continuing. You can spend points already in your Point Box, including points added by an administrator, without verifying your email. Buying new points has separate verification and eligibility requirements.`,
      ],
      [
        "Order adjustments",
        "An approved refund adjusts the Point Box. Support can record a correction to the points total. Review Point Box for your available points and recent activity. If you think a deduction or adjustment is incorrect, send support the game name or order reference and the approximate time.",
      ],
      [
        "Paid attempts and family profiles",
        "Confirming a deduction unlocks one attempt in the selected game. The paid timer runs until the attempt expires. Paid gameplay in a child profile requires the parent to enable it for that profile and authorize the attempt with their password.",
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
        "Independent accounts are available from age 15. Adults can set up profiles for younger players through an adult account. Choose a display name that avoids unnecessary personal details, keep the adult password private and use it to return from a child profile to parent mode.",
      ],
      [
        "Manage spending",
        "Purchases require an eligible, verified adult account with purchase controls enabled. Child mode blocks checkout and access to the parent’s purchase settings. The adult can enable paid gameplay for a specific profile and must enter their password to authorize a paid attempt.",
      ],
      [
        "Managing a child profile",
        "The adult account holder can manage or remove a profile from Family settings. Profile information is handled as described in the Privacy Policy. Contact support if you believe a profile was set up without appropriate permission or you want to review information associated with it.",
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
        "Play through the provided game controls. Do not use automation to falsify scores, manipulate points or payments, bypass account limits, or disrupt other players’ access. Do not use another person’s account or payment method without permission.",
      ],
      [
        "Report problems and request a review",
        "Report harmful conduct, unexpected account activity or a game defect through support. Include the relevant page and time. Braincepto may restrict an account to investigate misuse or protect other users. If you believe a restriction was applied in error, contact support for a review.",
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
        "Game controls and timing",
        "Review the game instructions for its timing and controls. Some puzzles rely on speed, visual memory or precise pointer input. The navigation, policies and support forms are available separately from the game boards.",
      ],
      [
        "Get help",
        "If a page, game or checkout step is difficult to use, contact support with the page or game name, your browser or device and the step that caused the issue. If you need information in a different format or help using a particular feature, tell us what would help.",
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
      [
        "Availability and errors",
        "Game access can be interrupted by a browser, network or service problem. Contact support if an interruption affected a paid attempt or your available points. The terms and refund policy explain how we review problems and what remedies may apply.",
      ],
    ],
  },
] as const;
