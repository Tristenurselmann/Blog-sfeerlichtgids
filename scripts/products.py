#!/usr/bin/env python3
"""Eén bron voor producten en prijzen op sfeerlichtgids.

Gebruik:  python3 scripts/products.py check   -> meldt afwijkingen, wijzigt niets
          python3 scripts/products.py apply   -> zet prijzen en prijsdatums op alle pagina's gelijk aan data/products.json

Werk eerst data/products.json bij (prijzen uit Magento Meerdanlicht, website 1) en zet
'gecontroleerd_op' op de datum van controle. Draai daarna 'apply'.
"""
import json, re, glob, sys, os, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAANDEN = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december']
data = json.load(open(os.path.join(ROOT, 'data/products.json')))
P = data['producten']
d = datetime.date.fromisoformat(data['gecontroleerd_op'])
datum = f'{d.day} {MAANDEN[d.month-1]} {d.year}'
fmt = lambda v: '€' + f'{v:.2f}'.replace('.', ',')
DATUM_RE = re.compile(r'(Prijzen (?:gecontroleerd op|bij Meerdanlicht op|en voorraad bij Meerdanlicht op)) \d{1,2} \w+ \d{4}')
BLOK_RE = re.compile(r'<div class="prod">.*?</div>|<tr>.*?</tr>|<dl class="rv-spec">.*?</dl>.*?/go/[^"]+"', re.S)

def verwerk(tekst, fname, meld):
    def blok(m):
        b = m.group(0)
        keys = set(re.findall(r'href="/go/([^"/?]+)\?', b))
        if len(keys) != 1: return b
        k = keys.pop()
        if k not in P:
            meld.append(f'{fname}: onbekend product {k} (voeg toe aan data/products.json)'); return b
        if not P[k].get('op_voorraad', True):
            meld.append(f'{fname}: {k} is niet op voorraad')
        goed = fmt(P[k]['prijs'])
        def prijs(pm):
            if pm.group(0) != goed: meld.append(f'{fname}: {k} {pm.group(0)} -> {goed}')
            return goed
        return re.sub(r'€\d+,\d\d', prijs, b)
    tekst = BLOK_RE.sub(blok, tekst)
    def dt(m):
        nieuw = f'{m.group(1)} {datum}'
        if m.group(0) != nieuw: meld.append(f'{fname}: prijsdatum -> {datum}')
        return nieuw
    tekst = DATUM_RE.sub(dt, tekst)
    # prijzen in de stijltest (JSON in de pagina): "price": "69,95" ... "purl": "/go/<key>?..."
    def js(m):
        k = m.group(3)
        if k not in P: meld.append(f'{fname}: onbekend product in stijltest {k}'); return m.group(0)
        goed = fmt(P[k]['prijs'])[1:]
        if m.group(2) != goed: meld.append(f'{fname}: stijltest {k} {m.group(2)} -> {goed}')
        return m.group(1) + goed + m.group(0)[len(m.group(1)) + len(m.group(2)):]
    return re.sub(r'("price": ")([^"]+)"[^{}]*?"purl": "/go/([^"?]+)', js, tekst)

if __name__ == '__main__':
    modus = sys.argv[1] if len(sys.argv) > 1 else 'check'
    meld = []
    for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        t = open(f).read(); n = verwerk(t, os.path.basename(f), meld)
        if modus == 'apply' and n != t: open(f, 'w').write(n)
    print('\n'.join(meld) or 'Alles klopt met data/products.json')
    if modus == 'check' and meld: sys.exit(1)
