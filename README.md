# Gold Desk

A trading dashboard for gold, Bitcoin and major forex pairs, with an optional MT5 Expert Advisor.

> **Risk warning:** this is a personal tool, not financial advice. The strategy is not proven profitable. Test on a demo account first.

## Features

- **Dashboard:** balance, today’s profit/loss %, candle or line chart, signal card and coloured entry zone
- **News:** this week’s USD events with impact dots and a buy/sell lean
- **Signals:** latest 20 signals marked TP, SL or OPEN
- **Calendar and Journal:** daily profit and loss from trades you enter
- **Settings:** timeframes, risk, maximum stop and more

## Strategy (Malaysian SNR)

1. **Storyline:** the latest daily rejection or breakout of a level.
2. **Level:** a fresh 4H or 1H level (candle close at a turn) on the storyline side.
3. **Entry:** a 15M or 5M candle that touches the level, closes back and engulfs.
4. **Exit:** stop beyond the last two candles, target the next opposite level (or 2R).
5. **Size:** fixed risk per trade, minimum 0.01 lot, no trade above 10% risk.

## Setup

### Web app
1. Turn on **Settings → Pages → Deploy from a branch → main / (root)**.
2. Get a free key from [twelvedata.com](https://twelvedata.com).
3. Open the app and sign in with your name and that key.

### News predictions (optional)
1. Get a free key from [aistudio.google.com](https://aistudio.google.com).
2. Add it under **Settings → Secrets and variables → Actions** as `GEMINI_API_KEY`.
3. Open **Actions → Update news → Run workflow**.

AI predictions cover high-impact events only. Other events use a forecast-versus-previous rule.

### MT5 Expert Advisor (optional)
1. Copy `GoldDesk_MTF.mq5` to `MQL5/Experts` and compile it in MetaEditor.
2. Attach it to a chart. It starts in **alerts only** mode.
3. Set `AutoTrade` to true to trade. Keep `AllowLive` false while testing on demo.

The EA needs MT5 running on a PC or VPS. The web app does not.

## Files

| File | Purpose |
|---|---|
| `index.html` | The web app |
| `predict.py` | Creates news predictions |
| `.github/workflows/news.yml` | Updates the news about every 6 hours |
| `news.json` | Created automatically |

## Limits

- Twelve Data’s free plan allows 8 requests a minute. Wait before switching pairs again.
- Signals are checked only while the app is open.
- Signal history ignores spread, and is saved separately on each device.
- The journal does not sync with MT5.
- The sign-in is for convenience, not security.

**Never commit API keys or account details to this repository.**
