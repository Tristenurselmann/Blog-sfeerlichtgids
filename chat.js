// Chatknop van Sfeerlichtgids. Plaatsen met: <script src="/chat.js" defer></script>
(function () {
  if (document.getElementById('sg-chat')) return;
  const host = document.createElement('div');
  host.id = 'sg-chat';
  const s = host.attachShadow({ mode: 'open' });
  s.innerHTML = `<style>
:host{all:initial}*{box-sizing:border-box}
.r{font-family:Figtree,"Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1F2622}
button,textarea{font:inherit;color:inherit}
button:focus-visible,a:focus-visible,textarea:focus-visible{outline:2px solid #1E5B4F;outline-offset:2px}
.knop{position:fixed;right:20px;bottom:20px;z-index:9998;min-height:48px;padding:0 20px;border:0;border-radius:10px;background:#1E5B4F;color:#fff;font-weight:600;cursor:pointer;box-shadow:0 4px 16px rgba(31,38,34,.25)}
.knop:hover,.stuur:hover{filter:brightness(1.1)}
.venster{position:fixed;right:20px;bottom:20px;z-index:9999;width:390px;max-width:calc(100vw - 24px);height:600px;max-height:calc(100dvh - 40px);display:flex;flex-direction:column;background:#FFFDF8;border:1px solid #DED6C6;border-radius:14px;overflow:hidden;box-shadow:0 12px 40px rgba(31,38,34,.28)}
[hidden]{display:none!important}
.kop{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 8px 14px 18px;background:#1F2622;color:#fff}
.kop b{display:block;font-family:Newsreader,Georgia,serif;font-weight:500;font-size:21px;line-height:1.2}.kop span{font-size:14px;color:#D9D3C7}
.dicht{width:44px;height:44px;border:0;background:none;color:#fff;font-size:26px;line-height:1;cursor:pointer}.dicht:focus-visible{outline-color:#F2C14E}
.log{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:14px;overscroll-behavior:contain}
.m{max-width:90%;overflow-wrap:anywhere}.ik{align-self:flex-end;background:#EAF1EC;border-radius:12px;padding:9px 14px}
.bot p{margin:0;white-space:pre-line}
.tips{display:flex;flex-direction:column;align-items:flex-start;gap:8px}.tips button{min-height:44px;text-align:left;padding:8px 14px;border:1px solid #1E5B4F;border-radius:10px;background:none;color:#1E5B4F;cursor:pointer}.kort{flex-flow:row wrap;margin-top:10px}.bot a{color:#1E5B4F;font-weight:600;text-underline-offset:3px}.bot .adv{margin-top:6px;font-size:14px;color:#5C605A}
.bot .terug{margin-top:10px;font-weight:600}
.tips button:hover{background:#EAF1EC}
form{display:flex;gap:8px;padding:12px 14px 6px;border-top:1px solid #DED6C6}
textarea{flex:1;height:48px;resize:none;padding:11px 12px;border:1px solid #8B8A7E;border-radius:10px;background:#fff}
.stuur{min-height:48px;padding:0 16px;border:0;border-radius:10px;background:#1E5B4F;color:#fff;font-weight:600;cursor:pointer}.stuur:disabled{opacity:.55;cursor:default}
.voet{margin:0;padding:0 14px 12px;font-size:13px;color:#5C605A}
@media(max-width:480px){.venster{right:0;bottom:0;width:100vw;max-width:none;height:100dvh;max-height:none;border:0;border-radius:0}.knop{right:14px;bottom:14px}}
</style><div class="r">
<button class="knop" type="button" aria-haspopup="dialog">Vraag het de gids</button>
<div class="venster" role="dialog" aria-label="Vraag het de gids" hidden>
<div class="kop"><div><b>Vraag het de gids</b><span>Automatische assistent, antwoordt uit deze site</span></div><button class="dicht" type="button" aria-label="Chat sluiten">×</button></div>
<div class="log" role="log" aria-live="polite"><div class="m bot"><p>Ik help je een lamp kiezen en stel daarvoor een paar korte vragen.</p><p class="terug">Voor welke ruimte zoek je licht?</p></div>
<div class="tips kort"><button type="button">Eettafel</button><button type="button">Woonkamer</button><button type="button">Slaapkamer</button><button type="button">Keuken</button><button type="button">Buiten</button></div></div>
<form><textarea rows="1" maxlength="400" aria-label="Je vraag" placeholder="Stel je vraag over licht"></textarea><button class="stuur">Vraag</button></form>
<p class="voet">De assistent kan fouten maken. Typ geen persoonlijke gegevens.</p></div></div>`;
  document.body.appendChild(host);
  const $ = q => s.querySelector(q), log = $('.log'), veld = $('textarea'), stuur = $('.stuur'), venster = $('.venster'), knop = $('.knop');
  const eerder = [{ v: '', a: 'Voor welke ruimte zoek je licht?' }];
  let bezig = false;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  // Zet het antwoord neer als tekst en maakt alleen de meegegeven lampnamen klikbaar.
  function toon(p, tekst, links) {
    p.textContent = '';
    let rest = tekst;
    links.map(l => ({ l, i: tekst.indexOf(l.naam) })).filter(x => x.i >= 0).sort((x, y) => x.i - y.i).forEach(({ l }) => {
      const i = rest.indexOf(l.naam);
      if (i < 0) return;
      const a = el('a', '', l.naam);
      a.href = l.url; a.target = '_blank'; a.rel = 'sponsored nofollow noopener';
      p.append(rest.slice(0, i), a);
      rest = rest.slice(i + l.naam.length);
    });
    p.append(rest);
  }
  function knoppen(lijst) {
    const d = el('div', 'tips kort');
    lijst.forEach(k => { const b = el('button', '', k); b.type = 'button'; b.onclick = () => vraag(k); d.append(b); });
    return d;
  }
  function open(aan) { venster.hidden = !aan; knop.hidden = aan; (aan ? veld : knop).focus(); }
  const haal = window.SG_LOKAAL || (async body => {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!j.antwoord) throw new Error('geen antwoord');
    return j;
  });
  async function vraag(v) {
    v = v.trim();
    if (!v || bezig) return;
    bezig = stuur.disabled = true; veld.value = '';
    s.querySelectorAll('.tips').forEach(t => t.remove());
    log.append(el('div', 'm ik', v));
    const b = el('div', 'm bot'), p = el('p', '', 'Ik zoek het op…');
    b.append(p); log.append(b); log.scrollTop = log.scrollHeight;
    try {
      const j = await haal({ vraag: v, eerder: eerder.slice(-20) });
      toon(p, j.antwoord, j.links || []);
      if (j.links) b.append(el('p', 'adv', 'Advertentielinks naar Meerdanlicht. Koop je via zo’n link, dan krijgen wij een vergoeding; jij betaalt hetzelfde.'));
      if (j.vraag) b.append(el('p', 'terug', j.vraag));
      if (j.keuzes && j.keuzes.length) b.append(knoppen(j.keuzes));
      eerder.push({ v, a: j.antwoord + (j.vraag ? '\n' + j.vraag : '') });
    } catch (e) { p.textContent = 'Het lukt nu niet om te antwoorden. Probeer het zo nog eens.'; }
    bezig = stuur.disabled = false;
    log.scrollTop = Math.max(0, b.offsetTop - log.offsetTop - 60);
    veld.focus();
  }
  knop.onclick = () => open(true);
  $('.dicht').onclick = () => open(false);
  venster.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  $('form').onsubmit = e => { e.preventDefault(); vraag(veld.value); };
  veld.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); vraag(veld.value); } });
  s.querySelectorAll('.tips button').forEach(t => (t.onclick = () => vraag(t.textContent)));
})();
