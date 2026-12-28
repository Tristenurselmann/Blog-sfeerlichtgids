#!/usr/bin/env python3
"""Maakt api/_corpus.json: alles wat de chatbot mag weten.

Bron: de tekst in <main> van elke pagina, plus data/products.json.
Draaien na elke inhoudelijke wijziging:  python3 scripts/chatcorpus.py
"""
import glob, json, os, re
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OVERSLAAN = {"lampkiezer.html", "kennisbank.html"}  # hulpmiddel / alleen links
WEG = {"script", "style", "svg", "aside", "figure", "nav", "form", "button", "select", "noscript"}
BLOK = {"p", "li", "tr", "h2", "h3", "h4", "div", "section", "summary", "details", "ul", "ol", "table", "br"}
MAX = 1400


class Pagina(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.main = False
        self.weg = []
        self.in_h1 = self.in_h2 = self.in_sum = False
        self.h1 = ""
        self.kop = ""
        self.stukken = []  # [kop, tekst]
        self.voor_faq = ""

    def nieuw(self, kop):
        self.kop = kop
        self.stukken.append([kop, ""])

    def handle_starttag(self, tag, attrs):
        if tag == "h1":
            self.in_h1 = True
        if tag == "main":
            self.main = True
            self.nieuw("")
        if not self.main:
            return
        if tag in WEG:
            self.weg.append(tag)
        if self.weg:
            return
        if tag == "h2":
            self.in_h2 = True
            self.nieuw("")
        elif tag == "summary":
            self.voor_faq = self.kop
            self.in_sum = True
            self.nieuw("")
        elif tag in ("td", "th"):
            self.stukken[-1][1] += " | "
        elif tag in BLOK:
            self.stukken[-1][1] += "\n"

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_h1 = False
        if tag == "main":
            self.main = False
        if self.weg:
            if tag == self.weg[-1]:
                self.weg.pop()
            return
        if not self.main:
            return
        if tag == "h2":
            self.in_h2 = False
        elif tag == "summary":
            self.in_sum = False
        elif tag == "details":
            self.nieuw(self.voor_faq)
        elif tag in BLOK:
            self.stukken[-1][1] += "\n"

    def handle_data(self, d):
        if self.in_h1:
            self.h1 += d
        if not self.main or self.weg or self.in_h1:
            return
        if self.in_h2 or self.in_sum:
            self.stukken[-1][0] += d
        else:
            self.stukken[-1][1] += d


def net(t):
    regels = [re.sub(r"\s+", " ", r).strip(" |") for r in t.split("\n")]
    return "\n".join(r for r in regels if r)


def zonder_verwijzing(t):
    """Haalt 'Lees meer'-zinnen en verwijzingen naar pagina's weg: de bot moet zelf antwoorden."""
    t = re.sub(r"Lees (meer|ook|verder)\b[^\n→]*→", "", t)
    t = re.sub(r"[^\n→.!?]{0,120}→", "", t)
    zin = r"(?<![^\s])[A-Z][^.!?\n]*(?:[Ll]ampkiezer|[Mm]aatwijzer|[Ll]ees (?:meer|ook|verder|hoe|alles)|[Bb]ekijk (?:ook|dan|onze|alle|de)|staat in (?:onze|de) gids)[^.!?\n]*[.!?]?"
    return net(re.sub(zin, "", t))


def knip(t):
    uit, nu = [], ""
    for r in t.split("\n"):
        if nu and len(nu) + len(r) > MAX:
            uit.append(nu)
            nu = ""
        nu += ("\n" if nu else "") + r
    return uit + ([nu] if nu else [])


def main():
    frag, gezien = [], set()
    for pad in sorted(glob.glob(os.path.join(ROOT, "*.html"))):
        naam = os.path.basename(pad)
        bron = open(pad, encoding="utf-8").read()
        if naam in OVERSLAAN or re.search(r'name="robots"[^>]*noindex', bron):
            continue
        p = Pagina()
        p.feed(bron)
        url = "/" if naam == "index.html" else "/" + naam[:-5]
        titel = net(p.h1).replace("\n", " ")
        for kop, tekst in p.stukken:
            kop, tekst = net(kop).replace("\n", " "), zonder_verwijzing(net(tekst))
            if len(tekst) < 40 or re.match(r"(Meer (over|kopen|\w+ en)|Past hier ook|Combineer met|Nog niet zeker)", kop):
                continue
            for deel in knip(tekst):
                if deel in gezien:  # zelfde tekst op meerdere pagina's
                    continue
                gezien.add(deel)
                frag.append({"u": url, "t": titel, "k": kop, "x": deel})
    d = json.load(open(os.path.join(ROOT, "data/products.json"), encoding="utf-8"))
    j, m, dag = d["gecontroleerd_op"].split("-")
    for slug, pr in d["producten"].items():
        if not pr["op_voorraad"]:
            continue
        prijs = f"{pr['prijs']:.2f}".replace(".", ",")
        paginas = ", ".join(re.sub("-", " ", x[:-5]) for x in pr["paginas"])
        frag.append({"u": "/go/" + slug, "t": pr["naam"], "k": "Product bij Meerdanlicht",
                     "x": f"{pr['naam']}. Prijs € {prijs}, gecontroleerd op {int(dag)}-{int(m)}-{j}. "
                          f"Op voorraad bij die controle. Genoemd op: {paginas}.", "p": 1,
                     "e": pr["prijs"], "d": f"{int(dag)}-{int(m)}-{j}", "g": paginas})
    uit = os.path.join(ROOT, "api/_corpus.json")
    json.dump(frag, open(uit, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(frag)} fragmenten, {len({f['u'] for f in frag if 'p' not in f})} pagina's, "
          f"{sum('p' in f for f in frag)} producten, {os.path.getsize(uit)//1024} kB")


main()
