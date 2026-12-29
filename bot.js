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
  Object.entries({ pair: 'XAU/USD', etf: '15min', bal: 2000, risk: 5, val: 100, feed: '' }).forEach(([k, v]) => $(k).value = v);
  $('key').value = process.env.TWELVE_KEY || '';
  const trades = fs.existsSync('trades.json') ? JSON.parse(fs.readFileSync('trades.json')) : [];
  await news();
  const e = (await get('15min')).slice(0, -1), U = t => ms(t) - 8 * 36e5;
  if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') await notify('Gold Desk bot is working (London breakout). XAUUSD ' + e.at(-1).c.toFixed(2));
  const open = trades.find(t => t.v === 2 && t.r == null);
  if (open) {
    const dir = open.sell ? -1 : 1;
    for (const x of e.filter(x => x.t > open.t)) {
      const stop = open.sell ? x.h >= open.sl : x.l <= open.sl, win = open.sell ? x.l <= open.tp : x.h >= open.tp;
      const time = lon(U(x.t)).hr >= 20 || lon(U(x.t)).day !== open.id;
      if (!stop && !win && !time) continue;
      const exit = time ? x.o : stop ? open.sl : open.tp;
      open.r = +((exit - open.entry) * dir / Math.abs(open.entry - open.sl)).toFixed(2);
      await notify((time ? 'CLOSE NOW (end of day) ' : stop ? 'Stop loss hit ' : 'Target hit ') + open.r + 'R');
      break;
    }
  } else {
    const g = evaluate(null, null, null, null, e);
    const age = Date.now() - (U(e.at(-1).t) + 9e5);
    if (g && age < 30 * 6e4 && !trades.some(t => t.v === 2 && t.id === g.id)) {
      trades.push({ ...g, v: 2 });
      await notify((g.sell ? 'SELL' : 'BUY') + ' XAUUSD about ' + g.entry.toFixed(2) + '\\nSL ' + g.sl.toFixed(2) + '\\nTP ' + g.tp.toFixed(2) + '\\nClose by 4am Malaysia time (3am in UK summer)');
    }
  }
  fs.writeFileSync('trades.json', JSON.stringify(trades, null, 1));
  fs.writeFileSync('trades.md', '# Paper trades\\n\\n| Time | Side | Entry | SL | TP | Result |\\n|---|---|---|---|---|---|\\n' +
    trades.filter(t => t.v === 2).map(t => '| ' + [t.t.slice(0, 16), t.sell ? 'Sell' : 'Buy', t.entry.toFixed(2), t.sl.toFixed(2), t.tp.toFixed(2), t.r == null ? 'open' : t.r + 'R'].join(' | ') + ' |').join('\\n') + '\\n');
  process.exit(0);
})().catch(err => { console.error(err.message); process.exit(1) });`;
eval(src + bot);
