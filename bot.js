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
  if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') await notify('Gold Desk bot is working (3 methods). XAUUSD ' + e.at(-1).c.toFixed(2));
  for (const t of trades.filter(t => t.v === 4 && t.res === undefined)) {
    const before = t.stop;
    resolve(t, e);
    if (t.res !== undefined) await notify(t.method + ' trade closed: ' + t.res + 'R');
    else if (t.stop !== before) await notify(t.method + ': MOVE STOP to ' + t.stop);
  }
  for (const g of evaluate(null, null, null, null, e, true)) {
    if (Date.now() - (U(g.t) + 9e5) > 30 * 6e4 || trades.some(t => t.id === g.id)) continue;
    trades.push({ ...g, v: 4 });
    await notify(g.method.toUpperCase() + ' (' + g.setup + ')\\n' + (g.sell ? 'SELL' : 'BUY') + ' XAUUSD about ' + g.entry.toFixed(2) + '\\nSL ' + g.sl.toFixed(2) + '\\nStop moves in 1R steps. Close by 5am Malaysia time (4am in UK summer)');
  }
  fs.writeFileSync('trades.json', JSON.stringify(trades, null, 1));
  fs.writeFileSync('trades.md', '# Paper signals\\n\\n| Time | Method | Side | Entry | SL | Result |\\n|---|---|---|---|---|---|\\n' +
    trades.filter(t => t.v === 4).map(t => '| ' + [t.t.slice(0, 16), t.method + ' (' + t.setup + ')', t.sell ? 'Sell' : 'Buy', t.entry.toFixed(2), t.sl.toFixed(2), t.res === undefined ? 'open' : t.res + 'R'].join(' | ') + ' |').join('\\n') + '\\n');
  process.exit(0);
})().catch(err => { console.error(err.message); process.exit(1) });`;
eval(src + bot);
