/* ============================================================
   EDIT THIS FILE ONLY — your site info and your coins.
   To add a coin: copy one { ... } block, paste it, change it.
   ============================================================ */

const SITE = {
  name: "team br0tex",
  tagline: "Every coin team br0tex launches, in one place. Live candle charts, verified contract addresses and the story behind each one — no guesswork, no fake links.",
  telegram: "https://t.me/your_channel",
  x: "https://x.com/your_account",
};

const COINS = [
  {
    name: "Example Coin",
    ticker: "EXMPL",
    // Contract address (mint) from pump.fun
    ca: "PUT_CONTRACT_ADDRESS_HERE",
    // Logo image link (leave "" to use the logo from DexScreener automatically)
    logo: "",
    tag: "new",            // new | trending | graduated
    launched: "2026-12-20",
    short: "One line that makes people curious.",
    story:
      "Write the story of this coin here. Why it exists, what the meme is, who it is for. Two or three short sentences read best.",
    // 3 short reasons people should like this coin (shown on the coin page)
    highlights: ["Fair launch on pump.fun", "Active community on Telegram", "Low fees on Solana"],
    telegram: "",
    x: "",
  },
  {
    name: "Second Coin",
    ticker: "SCND",
    ca: "PUT_CONTRACT_ADDRESS_HERE",
    logo: "",
    tag: "trending",
    launched: "2026-12-10",
    short: "Short and punchy description.",
    story: "The longer story goes here.",
    highlights: ["Trending this week", "Holders growing every day", "Verified contract below"],
    telegram: "",
    x: "",
  },
];
