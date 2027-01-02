// preview only, never merge: a new time opens every 15 seconds of play, so the window can be seen without years of play
{ const next = [b => { b.known.fireMade = true; b.known.fireMadeBy = Object.keys(CONCEPTS)[0]; }, b => { b.planted = 1; }, b => { b.settled = true; }]; let t = 0;
  setInterval(() => { const b = R && R.band; if (!b || b.gone || !next.length || HU.on || !ui.speed) return; if (++t < 15) return; t = 0; next.shift()(b); }, 1000); }
