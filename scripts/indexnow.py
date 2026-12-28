"""Meldt nieuwe, gewijzigde en verwijderde pagina's via IndexNow (Bing e.a.).
Gebruik: python3 scripts/indexnow.py <oude-commit> <nieuwe-commit> [--droog]"""
import json, re, subprocess, sys, time, urllib.error, urllib.request

SITE = "https://sfeerlichtgids.nl"
KEY = "a5ae1d5e5c5346f9863a83adfadec19f"


def url(bestand):
    naam = bestand[:-5]
    return SITE + "/" if naam == "index" else f"{SITE}/{naam}"


def gewijzigd(oud, nieuw):
    uit = subprocess.run(["git", "diff", "--no-renames", "--name-status", oud, nieuw, "--", "*.html"],
                         capture_output=True, text=True, check=True).stdout
    sitemap = set(re.findall(r"<loc>([^<]+)</loc>", open("sitemap.xml", encoding="utf-8").read()))
    lijst = []
    for regel in uit.splitlines():
        status, bestand = regel.split("\t", 1)
        u = url(bestand)
        if u in sitemap or status == "D":  # geen noindex- of testpagina's
            lijst.append(u)
    return sorted(lijst)


def main():
    droog = "--droog" in sys.argv
    oud, nieuw = [a for a in sys.argv[1:] if not a.startswith("--")][:2]
    urls = gewijzigd(oud, nieuw)
    print(f"{len(urls)} pagina's te melden", *urls, sep="\n  ")
    if droog or not urls:
        return
    data = json.dumps({"host": "sfeerlichtgids.nl", "key": KEY,
                       "keyLocation": f"{SITE}/{KEY}.txt", "urlList": urls}).encode()
    for poging in range(3):
        try:
            verzoek = urllib.request.Request("https://api.indexnow.org/indexnow", data=data,
                                             headers={"Content-Type": "application/json; charset=utf-8"})
            with urllib.request.urlopen(verzoek, timeout=30) as antwoord:
                print("IndexNow antwoord:", antwoord.status)
                return
        except urllib.error.HTTPError as fout:
            print("IndexNow fout:", fout.code, fout.read()[:300])
            if fout.code < 500 and fout.code != 429:
                sys.exit(1)
        except urllib.error.URLError as fout:
            print("Geen verbinding:", fout)
        time.sleep(30)
    sys.exit(1)


main()
