export const faqItems = (s) => [
  ["Who can use the platform?", "Anyone aged 18 or over who lives in a supported country. Some countries are restricted for legal reasons, and you are told at sign-up if yours is."],
  ["How much do I need to start?", `You can deposit from ${s.limits.minDeposit} ${s.limits.currency}, and the minimum stake on a contract is ${s.limits.minStake}.`],
  ["How do I deposit and withdraw?", "Use the Wallet page. Deposits are credited when your payment is confirmed. Withdrawals are reviewed before they are paid out to your own account."],
  ["Can I lose more than my stake?", "No. Each contract risks only the stake you pay when you buy it. But you can lose the whole stake on every contract, and many users lose money."],
  ["Do you take a margin?", `Yes. Every payout is priced with a built-in margin of about ${Math.round(s.limits.houseEdge * 100)}%. Over many trades, users get back less than they stake on average.`],
  ["What if I lose my connection during a trade?", "Contracts settle on our servers, so an open trade still settles and the result is waiting in your Portfolio when you return."],
  ["How do I close my account?", "Withdraw your balance, then open Profile, Privacy and choose Close account. Personal details are erased; financial records are kept because the law requires it."],
];

export const botFaq = (s) => [
  ["Do bots make a profit?", "No bot can promise a profit. Payouts include a built-in margin, so rule-based trading loses money on average. A bot only automates the rules you choose."],
  ["Can a bot lose more than my balance?", "No. A bot can only trade with the money in your wallet, and it stops when your balance is too low."],
  ["What stops a bot from running up losses?", "Every run needs a daily loss limit and has a daily trade cap. The bot checks them before each trade, and you can stop one bot or all bots at any time."],
  ["Does a bot keep trading when I close the app?", "Yes. Bots run on our servers until you stop them or a limit is reached. That is why the limits are required."],
  ["Can I run more than one bot?", "You can run each bot you own once at a time, each with its own market and limits."],
  ["What do I get when I buy a bot?", `A licence to use that bot on your account, for a one-time price of ${s.bots[0] ? s.bots[0].price : ""} ${s.limits.currency}. It is a tool, not a promise of results.`],
];

export const PAGES = {
  partners: (s) => ({
    title: "Partner programme",
    subtitle: "Earn a commission when people you refer trade.",
    sections: [
      {
        heading: "How it works",
        text: `You earn ${s.referral.level1Percent}% of the stakes of people you refer${s.referral.levels > 1 ? `, and ${s.referral.level2Percent}% of the stakes of the people they refer` : ""}. Commission comes from our revenue, never from other users' deposits, and it is paid whether your referrals win or lose.`,
        items: [
          { title: "Share your link", text: "Every account has a personal referral link on the Referrals page." },
          { title: "They sign up and trade", text: "When someone joins through your link and trades, commission is worked out on each settled trade." },
          { title: "You get paid automatically", text: "Commission goes straight to your wallet, and you can follow every referral in your dashboard." },
        ],
      },
      {
        heading: "An example",
        text: `If the people you refer stake ${(1000).toFixed(2)} ${s.limits.currency} in total, you earn ${((1000 * s.referral.level1Percent) / 100).toFixed(2)} ${s.limits.currency}, win or lose.`,
      },
      {
        heading: "Rules",
        text: "Partners are not our employees, are not financial advisers and cannot speak for us.",
        items: [
          { title: "No self-referral", text: "Using your own link or opening several accounts is prohibited." },
          { title: "No promises of profit", text: "Never tell anyone they will make money. Trading carries a high risk of loss." },
          { title: "Honest promotion", text: "Always show the risk warning, and respect age and country rules." },
        ],
      },
    ],
  }),
  security: () => ({
    title: "Security",
    subtitle: "How we protect your account and your money.",
    sections: [
      {
        heading: "Your account",
        text: "Several layers work together so a stolen password is not enough.",
        items: [
          { title: "Two-step verification", text: "Use an authenticator app such as Google Authenticator or Authy. Recovery codes are provided." },
          { title: "Human checks", text: "Sign-in and sign-up are protected against automated attacks." },
          { title: "Lockouts and rate limits", text: "Repeated wrong attempts lock the account for a while and slow attackers down." },
          { title: "Encrypted secrets", text: "Authenticator secrets are encrypted, and passwords are stored only as salted hashes." },
        ],
      },
      {
        heading: "The platform",
        text: "Behind the scenes, records are kept so they cannot be quietly changed.",
        items: [
          { title: "Double-entry ledger", text: "Every balance change goes into an append-only ledger that must always balance to zero." },
          { title: "Audit trail", text: "Logins, security changes and account actions are logged and cannot be edited." },
          { title: "Checkable prices", text: "We publish a fingerprint of each day's price seed in advance and reveal the seed afterwards, so prices can be checked." },
          { title: "Your data", text: "Download your data or close your account any time from your Profile." },
        ],
      },
    ],
  }),
  about: (s) => {
    const hasBots = s.bots.length > 0;
    return {
      title: `About ${s.name}`,
      subtitle: hasBots
        ? "Trading bots and volatility indices, with clear payouts and limits you control."
        : "Volatility indices with clear payouts and limits you control.",
      sections: [
        {
          heading: "What we do",
          text: `${s.name} lets eligible users trade digit contracts on volatility indices${hasBots ? " and run rule-based bots" : ""}, with mobile money deposits, results in seconds and the payout shown before every trade.`,
        },
        {
          heading: "How we work",
          text: "We try to be straightforward about how the product works.",
          items: [
            { title: "Margin disclosed", text: `Payouts include a built-in margin of about ${Math.round(s.limits.houseEdge * 100)}%. We say so openly.` },
            ...(hasBots ? [{ title: "Limits are required", text: "Every bot run needs a daily loss limit, so automation never runs without a ceiling." }] : []),
            { title: "Responsible by design", text: "Age checks, risk warnings and limits are part of the product." },
          ],
        },
        ...(s.company.name || s.company.address
          ? [{
              heading: "The company",
              text: "Who operates this platform.",
              items: [
                ...(s.company.name ? [{ title: "Operator", text: s.company.name }] : []),
                ...(s.company.address ? [{ title: "Address", text: s.company.address }] : []),
              ],
            }]
          : []),
      ],
    };
  },
  help: (s) => ({
    title: "Help centre",
    subtitle: "Answers to the most common questions.",
    sections: [],
    faq: faqItems(s),
  }),
  contact: (s) => {
    const items = [
      ...(s.company.supportEmail ? [{ title: "Email", text: s.company.supportEmail }] : []),
      ...(s.content.whatsapp ? [{ title: "WhatsApp", text: s.content.whatsapp }] : []),
      ...(s.content.phone ? [{ title: "Phone", text: s.content.phone }] : []),
      ...(s.company.address ? [{ title: "Address", text: s.company.address }] : []),
    ];
    return {
      title: "Contact us",
      subtitle: "We are here to help.",
      sections: [
        ...(items.length ? [{ heading: "Get in touch", text: "Choose the channel that suits you.", items }] : []),
        { heading: "Before you write", text: "Many answers are in the Help centre. For account security issues, include the email on your account, but never send your password or authenticator codes." },
      ],
    };
  },
};
