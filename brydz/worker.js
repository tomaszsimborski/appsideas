// Liczenie w tle, żeby stół się nie zacinał.
importScripts('rules.js', 'dds.js', 'bidding.js', 'play.js');
onmessage = e => {
  const { id, type, data } = e.data; let out = null;
  try {
    if (type === 'pick') out = Play.pick(data.view, data.level);
    if (type === 'judge') out = Play.judge(data.game, data.idx);
    if (type === 'table') out = DDS.table(DDS.masks(data.hands), { deadline: Date.now() + 40000 });
    if (type === 'tricks') { const { hands, contract: c } = data, v = DDS.tricks(DDS.masks(hands), c.strain, (c.declarer + 1) & 3, { deadline: Date.now() + 20000 }); out = v < 0 ? null : c.declarer & 1 ? 13 - v : v; }
  } catch (err) { console.error(err); }
  postMessage({ id, out });
};
