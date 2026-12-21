#!/usr/bin/env python3
"""Controle voor elke push: titel 45-60 tekens, meta description 120-160, uniek, JSON-LD geldig.
Gebruik: python3 scripts/check_seo.py   (exit-code 1 bij fouten)"""
import glob, html, json, re, sys
fouten, titels = [], {}
for f in sorted(glob.glob('*.html')):
    h = open(f, encoding='utf-8').read()
    t = re.search(r'<title>(.*?)</title>', h, re.S)
    d = re.search(r'<meta name="description" content="([^"]*)"', h)
    t = html.unescape(t.group(1).strip()) if t else ''
    d = html.unescape(d.group(1)) if d else ''
    if not 45 <= len(t) <= 60: fouten.append(f'{f}: titel {len(t)} tekens (45-60)')
    if not 120 <= len(d) <= 160: fouten.append(f'{f}: description {len(d)} tekens (120-160)')
    if t in titels: fouten.append(f'{f}: zelfde titel als {titels[t]}')
    titels[t] = f
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try: json.loads(m.group(1))
        except Exception as e: fouten.append(f'{f}: JSON-LD ongeldig ({e})')
print('\n'.join(fouten) or f'OK: {len(titels)} pagina\'s')
sys.exit(1 if fouten else 0)
