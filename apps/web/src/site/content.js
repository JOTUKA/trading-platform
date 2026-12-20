export const CONTRACT_INFO = {
  DIGITOVER: { name: "Over", wins: "The last digit of the exit price is higher than the digit you choose.", chance: "10% to 90%" },
  DIGITUNDER: { name: "Under", wins: "The last digit of the exit price is lower than the digit you choose.", chance: "10% to 90%" },
  DIGITEVEN: { name: "Even", wins: "The last digit is even (0, 2, 4, 6 or 8).", chance: "50%" },
  DIGITODD: { name: "Odd", wins: "The last digit is odd (1, 3, 5, 7 or 9).", chance: "50%" },
  DIGITMATCH: { name: "Matches", wins: "The last digit equals the digit you choose.", chance: "10%" },
  DIGITDIFF: { name: "Differs", wins: "The last digit is anything except the digit you choose.", chance: "90%" },
};

export const fmtX = (n) => `${Number(n).toFixed(2)}x`;

export const faqItems = (s) => [
  ["Who can use the platform?", "Anyone aged 18 or over who lives in a supported country. Some countries are restricted for legal reasons, and you will be told at sign-up if yours is."],
  ["How much do I need to start?", `You can deposit from ${s.limits.minDeposit} ${s.limits.currency}, and the minimum stake on a contract is ${s.limits.minStake}.`],
  ["How do I deposit and withdraw?", "Use M-Pesa from the Wallet page. Deposits are credited when M-Pesa confirms the payment. Withdrawals are reviewed before they are paid out to your M-Pesa number."],
  ["What are synthetic indices?", "Computer-generated price series that move randomly at a fixed level of volatility. They are not linked to any real market, so no news or events move them, and they never close."],
  ["Can I lose more than my stake?", "No. Each contract risks only the stake you pay when you buy it. But you can lose the whole stake on every contract, and many users lose money."],
  ["Do you take a margin?", `Yes. Every payout is priced with a built-in margin of about ${Math.round(s.limits.houseEdge * 100)}%. That means that over many trades, users get back less than they stake on average.`],
  ["Are the results fair?", "Prices come from a secret daily seed. We publish its hash before trading starts and reveal the seed after the day ends, so the day's prices can be checked. See the Fairness page."],
  ["What if I lose my connection during a trade?", "Contracts are settled on our servers, so an open trade still settles and the result is waiting in your Portfolio when you return."],
  ["How do referrals work?", `You earn ${s.referral.level1Percent}% of the stakes of people you refer, paid from our revenue and never from other users' deposits. See the Partners page.`],
  ["Why might you ask for identity documents?", "To keep the platform safe and to meet anti-money-laundering rules. We may ask for ID and a selfie before processing payments or withdrawals."],
  ["How do I close my account?", "Withdraw your balance, then open Profile, Privacy and choose Close account. Personal details are erased; financial records are kept because the law requires it."],
];

export const PAGES = {
  bots: (s) => ({
    title: "Trading bots",
    subtitle: "Automate your trades with limits you control. Launching soon.",
    sections: [
      { heading: "What a bot does", text: "A bot places trades for you using fixed rules, such as a chosen contract, stake and duration. It never gets tired, but it is never smarter than its rules." },
      {
        heading: "Built-in protection",
        text: "Every bot runs inside limits that you set and that we enforce on the server.",
        items: [
          { title: "Stake limit", text: "A maximum stake per trade that the bot cannot exceed." },
          { title: "Daily loss limit", text: "The bot stops by itself when your daily loss limit is reached." },
          { title: "Kill switch", text: "Stop any bot instantly from your phone or computer." },
          { title: "Full trade log", text: "See every trade a bot made and why." },
        ],
      },
      { heading: "Be realistic", text: "No bot can beat the platform margin over time. Bots do not remove risk, and they can lose money faster than you can trading by hand. We will never promise profit from a bot. Test with small stakes first. Pricing will be announced at launch." },
    ],
  }),
  partners: (s) => ({
    title: "Partner programme",
    subtitle: "Earn a commission when people you refer trade.",
    sections: [
      {
        heading: "How it works",
        text: `You earn ${s.referral.level1Percent}% of the stakes of people you refer${s.referral.levels > 1 ? `, and ${s.referral.level2Percent}% of the stakes of the people they refer` : ""}. Commission is paid from our revenue, never from other users' deposits, and it is paid whether your referrals win or lose.`,
        items: [
          { title: "1. Share your link", text: "Every account has a personal referral link in the Referrals page." },
          { title: "2. They sign up and trade", text: "When someone joins through your link and trades, commission is calculated on each settled trade." },
          { title: "3. You get paid automatically", text: "Commission goes straight to your wallet. Track every referral in your dashboard." },
        ],
      },
      { heading: "An example", text: `If the people you refer stake ${(1000).toFixed(2)} ${s.limits.currency} in total, you earn ${(1000 * s.referral.level1Percent / 100).toFixed(2)} ${s.limits.currency}, win or lose.` },
      {
        heading: "Rules",
        text: "Partners are not our employees, are not financial advisers and cannot speak for us.",
        items: [
          { title: "No self-referral", text: "Using your own link or opening several accounts is prohibited." },
          { title: "No promises of profit", text: "Never tell anyone they will make money. Trading carries a high risk of loss." },
          { title: "Honest promotion", text: "Always show the risk warning and respect age and country rules." },
        ],
      },
    ],
  }),
  security: () => ({
    title: "Security",
    subtitle: "How we protect your account and your money.",
    sections: [
      {
        heading: "Protecting your account",
        text: "Several layers work together so a stolen password is not enough.",
        items: [
          { title: "Two-step verification", text: "Use an authenticator app such as Google Authenticator or Authy. Recovery codes are provided." },
          { title: "Human verification", text: "Sign-in and sign-up are protected against bots." },
          { title: "Lockouts and rate limits", text: "Repeated wrong attempts lock the account for a period and slow down attackers." },
          { title: "Encrypted secrets", text: "Authenticator secrets are encrypted at rest, and passwords are stored only as salted hashes." },
        ],
      },
      {
        heading: "Protecting the platform",
        text: "Behind the scenes we keep records that cannot be quietly altered.",
        items: [
          { title: "Double-entry ledger", text: "Every balance change is recorded in an append-only ledger that must balance to zero." },
          { title: "Audit trail", text: "Logins, security changes and account actions are logged and cannot be edited." },
          { title: "Verified fairness", text: "Daily price seeds are committed to in advance. See the Fairness page." },
          { title: "Your data, your control", text: "Download your data or close your account any time from your Profile." },
        ],
      },
      { heading: "Coming next", text: "Identity verification with face matching and passkey sign-in (fingerprint or face unlock on your phone) are on our roadmap." },
    ],
  }),
  about: (s) => ({
    title: `About ${s.name}`,
    subtitle: "A fast, transparent platform for trading synthetic indices.",
    sections: [
      { heading: "What we do", text: `${s.name} lets eligible users trade digit contracts on computer-generated synthetic indices, with M-Pesa deposits, results in seconds and a clear payout shown before every trade.` },
      {
        heading: "How we work",
        text: "We try to be straightforward about how the product works.",
        items: [
          { title: "Margin disclosed", text: `Payouts include a built-in margin of about ${Math.round(s.limits.houseEdge * 100)}%. We say so openly.` },
          { title: "Verifiable prices", text: "Daily seed commitments let anyone check that prices were not changed after the fact." },
          { title: "Responsible by design", text: "Age checks, risk warnings and limits are part of the product, not an afterthought." },
        ],
      },
      {
        heading: "Company and regulation",
        text: "Details of the company that operates this platform.",
        items: [
          { title: "Operator", text: s.company.name || "Company details will be shown here." },
          { title: "Address", text: s.company.address || "-" },
          { title: "Licence and regulation", text: s.company.license || "Regulatory details will be shown here." },
        ],
      },
    ],
  }),
  help: (s) => ({
    title: "Help centre",
    subtitle: "Answers to the most common questions.",
    sections: [],
    faq: faqItems(s),
  }),
  contact: (s) => ({
    title: "Contact us",
    subtitle: "We are here to help.",
    sections: [
      {
        heading: "Get in touch",
        text: "Choose the channel that suits you.",
        items: [
          { title: "Email", text: s.company.supportEmail || "Support email will be shown here." },
          ...(s.content.whatsapp ? [{ title: "WhatsApp", text: s.content.whatsapp }] : []),
          ...(s.content.phone ? [{ title: "Phone", text: s.content.phone }] : []),
          ...(s.company.address ? [{ title: "Address", text: s.company.address }] : []),
        ],
      },
      { heading: "Before you write", text: "Many answers are in the Help centre. For account security issues, include the email on your account but never send your password or authenticator codes." },
    ],
  }),
};
