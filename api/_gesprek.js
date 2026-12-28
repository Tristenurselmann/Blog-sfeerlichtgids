// Het adviesgesprek: onthoudt wat de bezoeker vertelde en bepaalt de volgende vraag.
// Vaste vragen in plaats van vragen van het taalmodel: zo vraagt de bot nooit twee keer hetzelfde.
(function (root, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else root.SGGesprek = maak();
})(this, function () {
  const VRIJ = 'vrij';
  const RUIMTES = [['eettafel', /eettafel|eetkamer|\btafel\b/i], ['slaapkamer', /slaapkamer|nachtkast|\bbed\b/i], ['woonkamer', /woonkamer|zitkamer|\bbank\b/i],
    ['keuken', /keuken|kookeiland/i], ['buiten', /buiten|\btuin|terras|schutting|oprit|voordeur|gevel/i]];
  const VORMEN = [['rechthoekig', /rechthoek|\blange\b|\blang\b/i], ['rond', /\bronde\b|\brond\b(?!\s*\d)/i], ['ovaal', /ova(a)?l/i], ['vierkant', /vierkant/i]];
  const STIJLEN = [['japandi', /japandi/i], ['industrieel', /industri/i], ['landelijk', /landelijk/i], ['modern', /modern/i], ['scandinavisch', /scandi/i], ['rotan', /rotan|rieten/i], ['retro', /retro|vintage/i], ['art deco', /art.?deco/i]];
  const STIJLPAG = { japandi: 'japandi hanglamp eettafel', industrieel: 'industriele hanglamp eettafel', landelijk: 'landelijke hanglamp eettafel', modern: 'moderne hanglamp eettafel',
    scandinavisch: 'scandinavische hanglamp eettafel', rotan: 'rotan hanglamp eettafel', retro: 'retro hanglamp eettafel', 'art deco': 'art deco lamp' };
  const SOORT = {
    woonkamer: { Hanglamp: 'hanglamp woonkamer', Plafondlamp: 'plafondlamp woonkamer', Wandlamp: 'wandlamp woonkamer', 'Tafel- of vloerlamp': 'sfeerlampen woonkamer' },
    slaapkamer: { Hanglamp: 'hanglamp slaapkamer', Wandlamp: 'wandlamp slaapkamer', Nachtlampje: 'nachtlampje slaapkamer', Tafellampje: 'lampjes slaapkamer' },
    keuken: { Hanglamp: 'hanglamp keuken', Plafondlamp: 'plafondlamp keuken', Railverlichting: 'railverlichting keuken' },
    buiten: { Wandlamp: 'wandlamp buiten', 'Lamp met sensor': 'buitenlamp met sensor', Grondspots: 'grondspots buiten', 'Solar (zonne-energie)': 'solar tuinverlichting', 'Op batterij': 'buitenlamp op batterij' }
  };
  const SOORTRE = [['Hanglamp', /hanglamp/i], ['Plafondlamp', /plafond(lamp|ni)/i], ['Wandlamp', /wandlamp/i], ['Tafel- of vloerlamp', /tafellamp|vloerlamp|tafel- of vloer/i], ['Nachtlampje', /nachtlamp/i], ['Tafellampje', /tafellamp/i],
    ['Railverlichting', /\brail/i], ['Lamp met sensor', /sensor/i], ['Grondspots', /grondspot/i], ['Solar (zonne-energie)', /solar|zonne/i], ['Op batterij', /batterij|oplaadbaar/i]];
  const V = {
    ruimte: { t: 'Voor welke ruimte zoek je licht?', k: ['Eettafel', 'Woonkamer', 'Slaapkamer', 'Keuken', 'Buiten'] },
    vorm: { t: 'Welke vorm heeft je eettafel?', k: ['Rechthoekig', 'Rond', 'Ovaal', 'Vierkant'] },
    maat: { t: 'Hoe lang is je tafel, of hoe breed als hij rond is?', k: ['120 cm', '160 cm', '200 cm', '240 cm'] },
    stijl: { t: 'Welke stijl past bij je interieur?', k: ['Japandi', 'Industrieel', 'Landelijk', 'Modern', 'Scandinavisch', 'Rotan', 'Maakt niet uit'] },
    soort: { t: 'Wat voor lamp heb je in gedachten?', k: [] },
    budget: { t: 'Wat wil je maximaal uitgeven?', k: ['50 euro', '100 euro', '200 euro', 'Maakt niet uit'] },
    dimbaar: { t: 'Staat er op de verpakking van je lichtbron dat hij dimbaar is?', k: ['Ja', 'Nee'] },
    meerlampen: { t: 'Wil je nog meer lampen zien?', k: ['Ja', 'Nee'] },
    hoogte: { t: 'Wil je weten hoe hoog je de lamp hangt?', k: ['Ja', 'Nee'], q: 'Hoe hoog hangt een lamp boven de eettafel?' },
    licht: { t: 'Wil je weten hoeveel lumen je nodig hebt?', k: ['Ja', 'Nee'] },
    kleur: { t: 'Zal ik uitleggen welke lichtkleur sfeervol is?', k: ['Ja', 'Nee'], q: 'Hoeveel kelvin is warm licht?' },
    ander: { t: 'Zoek je ook nog licht voor een andere ruimte?', k: ['Eettafel', 'Woonkamer', 'Slaapkamer', 'Keuken', 'Buiten'] },
    meer: { t: 'Wat wil je nog meer weten over je verlichting?', k: [] }
  };
  const lumenVraag = r => ({ eettafel: 'Hoeveel lumen heb je nodig boven de eettafel?', slaapkamer: 'Hoeveel lumen in de slaapkamer?', woonkamer: 'Hoeveel lumen in de woonkamer?', keuken: 'Hoeveel lumen in de keuken?', buiten: 'Hoeveel lumen voor een buitenlamp?' })[r] || 'Hoeveel lumen per kamer?';
  const vind = (lijst, t) => (lijst.find(x => x[1].test(t)) || [])[0];
  const NEE = /^\s*(nee|neen|nope|niet nodig|hoeft niet)\b/i, JA = /^\s*(ja|jazeker|graag|yes|jep|oke|oké|ok|prima|doe maar)\b/i;
  const WEETNIET = /maakt niet uit|geen idee|weet (ik )?niet|geen voorkeur|geen (max|budget)|onbekend/i;
  const VRAAGVORM = /\?|\b(wat|welke?|hoe|hoeveel|waar|waarom|wie|wanneer|kan|mag|moet|is|zijn)\b/i;

  function maatUit(t, los) {
    let g = [...t.matchAll(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(cm|centimeter|meter|m)\b/gi)].map(m => parseFloat(m[1].replace(',', '.')) * (/^c/i.test(m[2]) ? 1 : 100));
    const x = t.match(/(\d{2,3})\s*[x×]\s*(\d{2,3})/i);
    if (x) g.push(+x[1], +x[2]);
    if (!g.length && los) { const n = t.match(/\d{1,3}(?:[.,]\d{1,2})?/); if (n) { const w = parseFloat(n[0].replace(',', '.')); g = [w < 5 ? w * 100 : w]; } }
    const m = Math.round(Math.max(0, ...g));
    return m >= 50 && m <= 500 ? m : undefined;
  }
  function budgetUit(t, los) {
    const m = t.match(/(?:€\s*)(\d{2,4})/) || t.match(/(\d{2,4})\s*(?:euro|eur\b|€)/i) || t.match(/(?:onder|tot|max(?:imaal)?|budget)\D{0,8}(\d{2,4})(?!\s*(?:cm|mm|m\b|k\b|kelvin|lumen|lm|watt))/i) || (los && t.match(/(\d{2,4})/));
    return m ? +m[1] : undefined;
  }
  // Vult s aan met wat er in één bericht staat. 'open' is de vraag die de bot net stelde.
  function lees(s, t, open) {
    const voor = JSON.stringify(s), r = vind(RUIMTES, t);
    if (r && r !== s.ruimte) { if (s.ruimte && s.ruimte !== r) { delete s.soort; delete s.gevraagdSoort; s.gesteld = {}; } s.ruimte = r; }
    const v = vind(VORMEN, t); if (v && (open === 'vorm' || /tafel/i.test(t) || v !== 'rechthoekig')) { s.vorm = v; if (/tafel/i.test(t) || open === 'vorm') s.ruimte = s.ruimte || 'eettafel'; }
    const st = vind(STIJLEN, t); if (st) s.stijl = st;
    const kan = Object.keys(SOORT[s.ruimte] || {}), so = SOORTRE.find(x => x[1].test(t) && (!kan.length || kan.includes(x[0])));
    if (so) s.soort = so[0];
    if (open === 'maat' || /tafel/i.test(t)) { const m = maatUit(t, open === 'maat'); if (m) s.maat = m; }
    const b = budgetUit(t, open === 'budget'); if (b) s.budget = b;
    if (WEETNIET.test(t) && ['vorm', 'maat', 'stijl', 'soort', 'budget'].includes(open)) s[open] = VRIJ;
    return JSON.stringify(s) !== voor;
  }
  const openVraag = a => Object.keys(V).find(k => String(a || '').trim().endsWith(V[k].t));
  // Leest het hele gesprek terug.
  function stand(eerder) {
    const s = { gesteld: {} };
    let open, laatste = '';
    for (const e of eerder) {
      const antw = isAntwoord(e.v, open);
      lees(s, e.v, open);
      if (!antw) laatste = e.v;
      open = openVraag(e.a);
      if (open === 'meerlampen' && !antw) s.lijstvraag = e.v; // hiermee is de lijst gevonden
      else if (open === 'meerlampen' && !JA.test(e.v)) s.lijstvraag = '';
      if (open) s.gesteld[open] = (s.gesteld[open] || 0) + 1;
    }
    return { s, open, laatste };
  }
  const losseRuimte = t => t.trim().split(/\s+/).length <= 3 && !!vind(RUIMTES, t) && !/lamp|spot|licht/i.test(t);
  function isAntwoord(t, open) {
    if (!open || open === 'meer' || t.split(/\s+/).length > 8) return false;
    if (JA.test(t) || NEE.test(t) || WEETNIET.test(t)) return true;
    if (VRAAGVORM.test(t)) return false;
    if (losseRuimte(t)) return true;
    const p = { gesteld: {} };
    if (open === 'ruimte' || open === 'ander') return !!vind(RUIMTES, t);
    lees(p, t, open);
    if (open === 'soort') return SOORTRE.some(x => x[1].test(t));
    return p[open] !== undefined;
  }
  function volgende(s, thema) {
    const vaak = k => (s.gesteld[k] || 0) >= 2, ooit = k => s.gesteld[k];
    let k;
    if (thema === 'meerlampen' || (thema && !ooit(thema))) k = thema;
    else if (!s.ruimte && (s.gesteld.ruimte || 0) < 5) k = 'ruimte';
    else {
      const rij = s.ruimte === 'eettafel' ? ['vorm', 'maat', 'stijl', 'budget'] : s.ruimte ? ['soort', 'budget'] : [];
      k = rij.find(x => s[x] === undefined && !vaak(x)) || (s.ruimte === 'eettafel' ? ['hoogte', 'licht', 'kleur', 'ander'] : ['licht', 'kleur', 'ander']).find(x => !ooit(x)) || 'meer';
    }
    let keuzes = V[k].k, t = V[k].t;
    if (k === 'soort') keuzes = Object.keys(SOORT[s.ruimte]);
    if (k === 'ander') keuzes = keuzes.filter(x => x.toLowerCase() !== s.ruimte);
    return { sleutel: k, vraag: t, keuzes };
  }
  // Lampmaat volgens de vuistregels van de gids.
  function lampmaat(s) {
    if (!(s.maat > 0)) return null;
    const r5 = n => Math.round(n / 5) * 5;
    if (s.vorm === 'rond' || s.vorm === 'vierkant') return { min: r5(s.maat * 0.42), max: r5(s.maat * 0.5), t: x => `één lamp van ongeveer Ø${x.min} tot ${x.max} cm, zo'n half zo breed als de tafel` };
    return { min: r5(s.maat / 3 + 1), max: r5(s.maat / 2), t: x => s.maat >= 160 ? `een langwerpige lamp van ongeveer ${x.min} tot ${x.max} cm, of twee tot drie lampen die samen zo breed zijn` : `een lamp van ongeveer ${x.min} tot ${x.max} cm breed` };
  }
  const eur = n => '€\u00a0' + n.toFixed(2).replace('.', ',');
  // Geeft altijd lampen terug. 'gezien' zijn lampen die al genoemd zijn. Volgorde: precies passend,
  // dan zelfde budget maar andere stijl of soort, dan iets duurder.
  function lampen(s, producten, gezien) {
    gezien = gezien || new Set();
    const heeft = (p, x) => p.pag.includes(x), tafel = s.ruimte === 'eettafel', enkel = s.vorm === 'rond' || s.vorm === 'vierkant';
    const max = s.budget > 0 ? s.budget : Infinity, m = tafel && lampmaat(s);
    const ruim = !s.ruimte ? producten : tafel ? producten.filter(p => p.pag.some(x => /eettafel/.test(x))) : producten.filter(p => p.pag.some(x => x.includes(s.ruimte) || (s.ruimte === 'buiten' && /buiten|solar/.test(x))));
    let pool = ruim, wens = '';
    if (tafel && STIJLPAG[s.stijl]) { pool = producten.filter(p => heeft(p, STIJLPAG[s.stijl]) || (s.stijl === 'rotan' && /rotan/i.test(p.t) && ruim.includes(p))); wens = s.stijl === 'rotan' ? ' van rotan' : ' in de stijl ' + s.stijl; }
    const pag = (SOORT[s.ruimte] || {})[s.soort];
    if (pag) pool = producten.filter(p => heeft(p, pag));
    const past = p => { if (!m || !enkel) return true; const d = p.t.match(/Ø\s*(\d+)/); return !!d && +d[1] >= m.min - 7 && +d[1] <= m.max + 7; };
    const lang = p => m && !enkel && s.maat >= 160 && (heeft(p, 'hanglampen boven lange eettafel') || heeft(p, 'balk hanglamp eettafel') || /[2-9]-lichts/.test(p.t));
    const punt = p => (lang(p) ? 2 : 0) + (heeft(p, 'beste hanglamp eettafel') ? 1 : 0);
    const nieuw = l => l.filter(p => !gezien.has(p.t));
    const best = l => nieuw(l).sort((a, b) => punt(b) - punt(a) || b.e - a.e);
    const goedkoopst = l => nieuw(l).sort((a, b) => a.e - b.e).slice(0, 2);
    const eerder = gezien.size > 0, tot = max < Infinity ? ' tot €\u00a0' + max : '';
    const anders = tafel ? 'een andere stijl' : 'een ander soort';
    const stappen = [
      [best(pool.filter(p => p.e <= max && past(p))), n => eerder ? (n === 1 ? 'Deze past ook:' : 'Deze passen ook:') : n === 1 ? `Deze lamp${wens} past bij wat je vertelde:` : `Deze lampen${wens} passen bij wat je vertelde:`],
      [pool === ruim ? [] : best(ruim.filter(p => p.e <= max && past(p))), () => [...gezien].some(t => !pool.some(p => p.t === t)) ? `Deze passen ook, in ${anders}:` : `${eerder ? 'Andere lampen' : 'Lampen'}${wens || ' van dit soort'}${tot} heb ik niet${m && enkel ? ' in jouw maat' : ''}. In ${anders} wel:`],
      [goedkoopst(pool.filter(p => p.e > max && past(p))), () => `${eerder ? 'Verder' : 'Hiervoor'} vind ik niets${tot}. Dit kost iets meer:`],
      [best(pool.filter(p => p.e <= max)), () => 'Precies in jouw maat heb ik niets meer. Deze wijken af van het maatadvies:'],
      [goedkoopst(pool), () => 'Dit komt het dichtst in de buurt:']
    ];
    const stap = stappen.find(x => x[0].length);
    if (!stap) return null;
    const kies = stap[0].slice(0, 3);
    return (m && !eerder ? `Boven jouw tafel van ${s.maat} cm past ${m.t(m)}.\n` : '') + stap[1](kies.length) + '\n' + kies.map(p => `• ${p.t}: ${eur(p.e)}`).join('\n')
      + `\nPrijzen van ${kies[0].d} bij Meerdanlicht; ze kunnen zijn veranderd.` + (tafel ? ' Controleer nog wel de precieze maat.' : '');
  }
  const kapitaal = t => t[0].toUpperCase() + t.slice(1);
  // Reactie op een gegeven antwoord, als er geen opzoekvraag loopt.
  function reactie(s, open, producten) {
    if (s[open] === VRIJ) return 'Geen probleem, dan houd ik het breed.';
    if (open === 'maat' || (open === 'vorm' && s.maat > 0)) { const m = lampmaat(s); return `Bij een ${s.vorm && s.vorm !== VRIJ ? { rond: 'ronde', ovaal: 'ovale', vierkant: 'vierkante', rechthoekig: 'rechthoekige' }[s.vorm] + ' ' : ''}tafel van ${s.maat} cm past ${m.t(m)}.`; }
    if (open === 'vorm') return { rond: 'Boven een ronde tafel hang je één ronde lamp in het midden.', vierkant: 'Boven een vierkante tafel hang je één lamp in het midden.', ovaal: 'Boven een ovale tafel past een langwerpige lamp, of twee lampen op een rij.', rechthoekig: 'Boven een rechthoekige tafel past een langwerpige lamp, of twee tot drie lampen op een rij.' }[s.vorm];
    if (open === 'stijl') return `${kapitaal(s.stijl)}, daar heb ik lampen bij.`;
    if (open === 'soort') return `${s.soort}, duidelijk.`;
    return { eettafel: 'Boven de eettafel draait het om de juiste maat en hoogte.', woonkamer: 'In de woonkamer werken meerdere lichtpunten samen het mooist.', slaapkamer: 'In de slaapkamer wil je vooral rustig, warm licht.', keuken: 'In de keuken heb je goed werklicht nodig, plus sfeer.', buiten: 'Buiten let je ook op de IP-waarde: de bescherming tegen water.' }[s.ruimte] || 'Goed om te weten.';
  }
  const samenvatting = s => ['ruimte', 'vorm', 'maat', 'stijl', 'soort', 'budget'].filter(k => s[k] && s[k] !== VRIJ).map(k => `${k}: ${s[k]}${k === 'maat' ? ' cm' : k === 'budget' ? ' euro' : ''}`).join(', ');
  return { V, losseRuimte, stand, lees, isAntwoord, volgende, reactie, lampen, lampmaat, samenvatting, lumenVraag, JA, NEE, WEETNIET };
});
