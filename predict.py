import json, os, re, time, datetime as dt, urllib.request

KEY = os.environ.get("GEMINI_API_KEY")
events = json.load(open("new.json"))
try:
    old = {(e["title"], e["date"]): e.get("pred") for e in json.load(open("news.json"))}
except Exception:
    old = {}

def ask(e):
    prompt = f"""Today is {dt.date.today()}. Upcoming US release: {e['title']} at {e['date']}.
Forecast: {e.get('forecast') or 'none'}. Previous: {e.get('previous') or 'none'}.
Search the web for: recent actual results of this release and how gold reacted, the current
US economy and Fed stance, and recent related news. Then judge gold's (XAUUSD) likely move.
1 pip = $0.10. Be realistic about size; large moves are rare. If unclear, use "none".
Reply with JSON only:
{{"direction":"buy|sell|none","pips":number,"whipsaw":true|false,"reason":"under 90 words"}}
direction is the final direction. whipsaw means gold first moves the other way, then reverses."""
    body = {"contents": [{"parts": [{"text": prompt}]}], "tools": [{"google_search": {}}]}
    req = urllib.request.Request(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",
          json.dumps(body).encode(), {"content-type": "application/json", "x-goog-api-key": KEY})
    data = json.load(urllib.request.urlopen(req, timeout=300))
    text = "".join(b.get("text", "") for b in data["candidates"][0]["content"]["parts"])
    time.sleep(10)
    p = json.loads(re.search(r'\{[^{}]*"direction"[^{}]*\}', text).group(0))
    d, pips = p["direction"], float(p["pips"])
    if d not in ("buy", "sell"):
        label, side = "No lean", 0
    else:
        side = 1 if d == "buy" else -1
        size = "Whipsaw" if p["whipsaw"] else "FM" if pips > 1000 else "Normal" if pips >= 500 else "Lean"
        label = f"{size} {d.title()}"
    return {"label": label, "side": side, "pips": pips, "reason": p["reason"], "made": time.time()}

now = dt.datetime.now(dt.timezone.utc)
for e in events:
    if e.get("country") != "USD" or e.get("impact") != "High":
        continue
    pred = old.get((e["title"], e["date"]))
    if KEY and dt.datetime.fromisoformat(e["date"]) > now and (not pred or time.time() - pred["made"] > 20 * 3600):
        try:
            pred = ask(e)
        except Exception as err:
            print("Prediction failed:", e["title"], err)
    if pred:
        e["pred"] = pred

json.dump(events, open("news.json", "w"), indent=1)
