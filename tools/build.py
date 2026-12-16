#!/usr/bin/env python3
"""Write the star data into index.html.

Reads sources/10pc-sample.csv (the 10 parsec sample, Reyle et al. 2021, as on
VizieR in 2023), checks its SHA-256 fingerprint, and replaces the block between
the markers "// DATA START" and "// DATA END" in index.html. Only the Python
standard library is used.

    python3 tools/build.py              write the data into index.html
    python3 tools/build.py --check      exit 1 if index.html is out of date

After writing, run: node tests/page-check.mjs index.html --fix-fingerprints
(the script block changed, so its fingerprint in the security policy must too).
"""
import csv
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "sources" / "10pc-sample.csv"
PAGE = ROOT / "index.html"
SOURCE_SHA256 = "a46505bb42d43011a51f411bb319e6089baaa552a491bda87157d9169ddadb1a"

# Well-known names for some systems, keyed by the catalogue's SYSTEM_NAME.
# Everything else is labelled by rule (see label()).
KNOWN_NAMES = {
    "alf Cen": "Alpha Centauri",
    "alf CMa": "Sirius",
    "alf CMi": "Procyon",
    "alf Aql": "Altair",
    "alf Lyr": "Vega",
    "alf PsA": "Fomalhaut",
    "omi02 Eri": "40 Eridani",
    "HD 95735": "Lalande 21185",
    "G 272-61": "UV Ceti",
    "V1216 Sgr": "Ross 154",
    "HH And": "Ross 248",
    "HD 217987": "Lacaille 9352",
    "FI Vir": "Ross 128",
    "BD+59 1915": "Struve 2398",
    "IRAS 00156+4344": "Groombridge 34",
    "L 372-58": "GJ 1061",
    "AX Mic": "Lacaille 8760",
    "HD 239960": "Kruger 60",
    "V2306 Oph": "Wolf 1061",
    "Wolf 28": "van Maanen's Star",
}

GREEK = {
    "alf": "Alpha", "bet": "Beta", "gam": "Gamma", "del": "Delta", "eps": "Epsilon",
    "zet": "Zeta", "eta": "Eta", "tet": "Theta", "iot": "Iota", "kap": "Kappa",
    "lam": "Lambda", "mu.": "Mu", "nu.": "Nu", "ksi": "Xi", "omi": "Omicron",
    "pi.": "Pi", "rho": "Rho", "sig": "Sigma", "tau": "Tau", "ups": "Upsilon",
    "phi": "Phi", "chi": "Chi", "psi": "Psi", "ome": "Omega",
}


def label(system_name):
    """A readable label: a known name, or the catalogue name with Greek letters spelled out."""
    if system_name in KNOWN_NAMES:
        return KNOWN_NAMES[system_name]
    first, _, rest = system_name.partition(" ")
    for short, long in GREEK.items():
        if first.startswith(short) and rest:
            number = first[len(short):].lstrip("0")
            return f"{long}{'-' + number if number else ''} {rest}"
    return system_name


def number(text, digits):
    text = text.strip()
    return None if text == "" else round(float(text), digits)


def build():
    raw = SOURCE.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    if digest != SOURCE_SHA256:
        sys.exit(f"{SOURCE.name} has changed: SHA-256 {digest}")
    rows = list(csv.DictReader(raw.decode("utf-8").splitlines()))

    systems = {}
    for row in rows:
        key = int(row["NB_SYS"])
        system = systems.setdefault(key, {"name": label(row["SYSTEM_NAME"]), "planets": 0, "objects": []})
        if row["OBJ_CAT"] == "Planet":
            system["planets"] += 1
            continue
        name = row["COMMON_NAME"].strip() or row["OBJ_NAME"].strip()
        if name != row["OBJ_NAME"].strip():
            name = f"{row['OBJ_NAME'].strip()} ({name})"
        system["objects"].append([
            name,
            row["OBJ_CAT"].rstrip("?"),          # *, LM, WD or BD ("?" = type not certain)
            row["SP_TYPE"].strip(),
            number(row["RA"], 7),                 # degrees
            number(row["DEC"], 7),                # degrees
            number(row["EPOCH"], 1),              # year of the position
            number(row["PARALLAX"], 4),           # milliarcseconds
            number(row["PMRA"], 3),               # mas/yr, already times cos(dec)
            number(row["PMDEC"], 3),              # mas/yr
            number(row["RV"], 3),                 # km/s, null if not measured
            number(row["V"], 2),                  # V magnitude, null if not listed
        ])
    data = [[s["name"], s["planets"], s["objects"]] for _, s in sorted(systems.items()) if s["objects"]]
    text = json.dumps(data, separators=(",", ":"), ensure_ascii=True)
    lines = ",\n".join(json.dumps(d, separators=(",", ":"), ensure_ascii=True) for d in data)
    block = f"// DATA START (written by tools/build.py; do not edit by hand)\nconst SYSTEMS = [\n{lines}\n];\n// DATA END"
    assert json.loads("[" + lines + "]") == json.loads(text)
    return block, data


def main():
    block, data = build()
    page = PAGE.read_text(encoding="utf-8")
    start = page.index("// DATA START")
    end = page.index("// DATA END") + len("// DATA END")
    new = page[:start] + block + page[end:]
    objects = sum(len(s[2]) for s in data)
    if "--check" in sys.argv:
        if new != page:
            sys.exit("index.html is out of date: run python3 tools/build.py")
        print(f"index.html is up to date: {len(data)} systems, {objects} objects")
        return
    PAGE.write_text(new, encoding="utf-8")
    print(f"wrote {len(data)} systems, {objects} objects into index.html")


if __name__ == "__main__":
    main()
