---
name: project-freqtrade-turtle-swing
description: "Bryan's Freqtrade TurtleSwing crypto bot — both dry-runs deleted 24 Dec 2026 at his request; strategies, backtests and install still in Trading\\freqtrade"
metadata:
  node_type: memory
  type: project
  originSessionId: 8e56acde-2208-46ab-a2c9-e24cdef9a43f
  modified: 2026-12-24T16:39:11.114Z
---

**Status (24 Dec 2026):** Bryan asked for the trading dry-run to be deleted. Both bots stopped; the
Startup shortcut, `Mulai dry-run.bat`, both dry-run databases, logs and Telegram configs went to the
Recycle Bin. 0 trades in either robot over the whole run (16 Nov–24 Dec 2026). Do not restart it
unless he asks. The two Telegram bots themselves ("Turtle Swing", "Turtle Swing 2") were not deleted.

**What is left** in `C:\Bryan De Great\Trading\freqtrade\` (outside any git repo): `.venv` (Freqtrade
2026.10, native Windows, Python 3.14), `config.json` (dry_run true), `user_data\strategies\TurtleSwing.py`
+ `TurtleSwing2pct.py` (subclass, `risk_per_trade = 0.02`), price data and backtest results.

**Rule card** (Turtle System 1, crypto spot, long only, daily candles, BTC/USDT + ETH/USDT):
close above SMA200 filter; buy on close > previous 20-day high; sell on close < previous 10-day low;
stoploss 2×ATR(20) fixed at entry; size = 1% (or 2%) account risk per trade; max 2 open trades.
"Trading" for him means swing trades of days–weeks, not minute-by-minute.

**Exchange:** from his home internet only Gate.io's API answered (16 Nov 2026); Binance, OKX, Bybit
and Kraken timed out. Which exchange is legal in Indonesia for real money was never checked.

**Backtests (Gate data, 1000 USDT, rules fixed before seeing data):**
| | 2020-01-01→2026-11-15 | from 8 Nov 2021 top |
|---|---|---|
| Card 1% risk | +178.6%, worst drop 15.0% | +22.6%, 10.9% |
| Card 2% risk | +478.7%, 19.7% | +47.0%, 19.5% |
| Hold 50/50 lump | +1054.5%, 77.8% | −32.6%, 76.8% |
| DCA monthly 50/50 | +104.0%, 75.8% | +16.2%, 54.0% |
50 trades is a small sample. `lookahead-analysis` and `recursive-analysis` were clean.

**How to apply if revived:** bring the files back from the Recycle Bin or recreate them; real results
only (the bot decides from the rule card), rerun `lookahead-analysis` after any strategy change. The
stoploss does not run while the laptop is off. Ties to [[user-investing-approach]].
