// Runs the same rules as index.html, sends alerts and records paper trades. Places no real orders.
const fs = require('fs');
const src = fs.readFileSync('index.html', 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const els = {}, stub = () => ({ value: '', style: {}, dataset: {}, classList: { toggle() {} } });
global.document = { hidden: true, getElementById: i => els[i] || (els[i] = stub()), querySelectorAll: () => [], addEventListener() {} };
global.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null }, setItem(k, v) { this.m[k] = v } };
global.location = { hash: '' }; global.scrollTo = global.addEventListener = global.setInterval = () => {};

async function notify(text) {
  console.log(text);
  const { TELEGRAM_TOKEN: t, TELEGRAM_CHAT_ID: c } = process.env;
  if (!t || !c) return;
  const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: 'POST',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: c, text }) });
  if (!r.ok) console.log('Telegram failed', r.status);
}

const bot = `
;(async () => {
  Object.entries({ pair: 'XAU/USD', etf: '15min', bal: 2000, risk: 5, val: 100, pips: 100, feed: '' })
    .forEach(([k, v]) => $(k).value = v);
  $('key').value = process.env.TWELVE_KEY || '';
  const trades = fs.existsSync('trades.json') ? JSON.parse(fs.readFileSync('trades.json')) : [];
  const [w, d, h4, h1, e] = (await Promise.all([get('1week'), get('1day'), get('4h'), get('1h'), get('15min')]))
    .map(c => c.slice(0, -1));
  if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') await notify('Gold Desk bot is working. XAUUSD ' + e.at(-1).c.toFixed(2));
  const open = trades.find(t => t.trail == null || t.fixed == null);
  if (open) {
    const dir = open.sell ? -1 : 1, risk = Math.abs(open.entry - open.sl);
    const r = p => +((p - open.entry) * dir / risk).toFixed(2);
    for (const x of e.filter(x => x.t > open.last)) {
      const touched = p => open.sell ? x.h >= p : x.l <= p, win = open.sell ? x.l <= open.tp : x.h >= open.tp;
      if (open.fixed == null && (touched(open.sl) || win)) {
        open.fixed = r(touched(open.sl) ? open.sl : open.tp);
        await notify('Fixed-stop result: ' + open.fixed + 'R');
      }
      if (open.trail == null) {
        if (touched(open.stop) || win) {
          open.trail = r(touched(open.stop) ? open.stop : open.tp);
          await notify('CLOSE trade (trailing): ' + open.trail + 'R');
        } else {
          open.best = open.sell ? Math.min(open.best, x.l) : Math.max(open.best, x.h);
          const next = open.best - dir * risk;
          if ((open.best - open.entry) * dir >= risk && (next - open.stop) * dir > 0) {
            open.stop = +next.toFixed(2);
            await notify('MOVE STOP to ' + open.stop);
          }
        }
      }
      open.last = x.t;
    }
  } else {
    const g = evaluate(w, d, h4, h1, e, true);
    const age = Date.now() + 8 * 36e5 - (ms(e.at(-1).t) + 9e5); // minutes matter: skip old candles
    if (g && age < 30 * 6e4 && !trades.some(t => t.id === g.id)) {
      trades.push({ ...g, stop: g.sl, best: g.entry, last: g.t });
      await notify((g.sell ? 'SELL' : 'BUY') + ' XAUUSD ' + g.entry.toFixed(2) + '\\nSL ' + g.sl.toFixed(2) + '\\nTP ' + g.tp.toFixed(2) + '\\nCandle ' + g.t.slice(0, 16));
    }
  }
  fs.writeFileSync('trades.json', JSON.stringify(trades, null, 1));
  const show = v => v == null ? 'open' : v + 'R';
  fs.writeFileSync('trades.md', '# Paper trades\\n\\n| Time | Side | Entry | SL | TP | Fixed | Trailing |\\n|---|---|---|---|---|---|---|\\n' +
    trades.map(t => '| ' + [t.t.slice(0, 16), t.sell ? 'Sell' : 'Buy', t.entry.toFixed(2), t.sl.toFixed(2), t.tp.toFixed(2), show(t.fixed), show(t.trail)].join(' | ') + ' |').join('\\n') + '\\n');
  process.exit(0);
})().catch(err => { console.error(err.message); process.exit(1) });`;
eval(src + bot);
