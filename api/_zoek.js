// Zoekt in het corpus (BM25) en bepaalt of een vraag binnen het hek valt.
(function (root, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else root.SGZoek = maak();
})(this, function () {
  const STOP = new Set(('de het een en of van voor in op aan bij met zonder door over onder boven naar uit tot om te er ik je jij jouw jullie ' +
    'mijn me mij we wij ons onze hij zij ze zijn is ben bent was waren wordt worden word heb hebt heeft hebben had kan kun kunt kunnen ' +
    'mag moet moeten wil wilt willen zal zou zullen wat welke welk wie waar wanneer waarom hoe hoeveel hoeft die dat dit deze dan als ' +
    'maar ook nog al wel niet geen meer veel beste goed goede het beste graag even eens iets iemand past passen kies kiezen nodig ' +
    'vertel uitleg leg uit geef advies hoi hallo hey dag bedankt dank alsjeblieft aub ja nee zo toch eigenlijk precies nou eh doe doen ' +
    'gaat gaan ga komt kom komen heet jullie the a is what how zit staat hangt hang hangen weet moeten echt best tussen per ongeveer').split(' '));
  const SYN = { lampen: 'lamp', kosten: 'prijs', kost: 'prijs', duur: 'prijs', prijzen: 'prijs', goedkope: 'goedkoop', dimbare: 'dimbaar', dimmen: 'dimbaar',
    dimmer: 'dimmer', living: 'woonkamer', zitkamer: 'woonkamer', tuinlamp: 'buitenlamp', tuinlampen: 'buitenlamp', kelvin: 'kelvin', hoog: 'hoogte', hoge: 'hoogte',
    commissie: 'commissie', verdienen: 'commissie' };
  function stam(w) {
    if (SYN[w]) return SYN[w];
    if (w.length > 5 && w.endsWith('en')) w = w.slice(0, -2);
    else if (w.length > 4 && (w.endsWith('s') || w.endsWith('e'))) w = w.slice(0, -1);
    if (w.length > 3 && w[w.length - 1] === w[w.length - 2] && !/[aeiou0-9]/.test(w[w.length - 1])) w = w.slice(0, -1);
    w = w.replace(/v$/, 'f').replace(/z$/, 's').replace(/([aeou])\1(?=[^aeiou]$)/, '$1');
    return w;
  }
  function woorden(t) {
    return (t.toLowerCase().replace(/\bm2\b|m²/g, ' vierkante meter').normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) || [])
      .filter(w => !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map(stam);
  }
  function maakIndex(corpus) {
    const docs = corpus.map(f => {
      const tf = new Map();
      const tel = (t, n) => woorden(t).forEach(w => tf.set(w, (tf.get(w) || 0) + n));
      tel(f.x, 1); tel(f.k, 3); tel(f.t, 2);
      let len = 0; tf.forEach(n => (len += n));
      return { tf, len };
    });
    const df = new Map();
    docs.forEach(d => d.tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
    const gem = docs.reduce((s, d) => s + d.len, 0) / docs.length;
    const N = docs.length;
    const idf = w => Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));
    return function zoek(vraag, n) {
      const q = [...new Set(woorden(vraag))];
      if (!q.length) return { dekking: 0, treffers: [], termen: 0 };
      const totaal = q.reduce((s, w) => s + idf(w), 0);
      const r = docs.map((d, i) => {
        let s = 0, c = 0;
        for (const w of q) {
          const f = d.tf.get(w);
          if (!f) continue;
          c += idf(w);
          s += idf(w) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.len / gem));
        }
        return { i, s: s * (0.5 + c / totaal), c: c / totaal };
      }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
      const top = [], perPagina = {};
      for (const x of r) {
        const f = corpus[x.i];
        const sleutel = f.p ? 'product' : f.u;
        if ((perPagina[sleutel] = (perPagina[sleutel] || 0) + 1) > 2) continue;
        top.push(Object.assign({ score: x.s, dekking: x.c }, f));
        if (top.length === n) break;
      }
      return { dekking: Math.max(0, ...top.slice(0, 3).map(t => t.dekking)), treffers: top, termen: q.length };
    };
  }
  return { maakIndex, woorden };
});
