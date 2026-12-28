#!/usr/bin/env python3
"""Zet tijdens de Vercel-build de chatknop op elke pagina. De bronbestanden in git blijven ongewijzigd.

Chat uitzetten? Haal buildCommand en outputDirectory uit vercel.json.
"""
import glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAG = '<script src="/chat.js" defer></script>'
ZONDER = {"lampkiezer.html"}  # heeft zijn eigen stappen; de knop zit daar in de weg
n = 0
for pad in glob.glob(os.path.join(ROOT, "*.html")):
    if os.path.basename(pad) in ZONDER:
        continue
    h = open(pad, encoding="utf-8", newline="").read()
    i = h.rfind("</body>")
    if TAG in h or i < 0:
        continue
    open(pad, "w", encoding="utf-8", newline="").write(h[:i] + TAG + "\n" + h[i:])
    n += 1
print(f"chatknop op {n} pagina's")
