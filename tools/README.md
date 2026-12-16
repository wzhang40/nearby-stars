# Tools

## build.py

Writes the star data from `sources/10pc-sample.csv` into `index.html`, between the lines `// DATA START` and `// DATA END`. Python 3 standard library only; no network.

    python3 tools/build.py            # write the data
    python3 tools/build.py --check    # exit 1 if index.html is out of date

It first checks the source file's SHA-256 fingerprint and stops if the file has changed. It leaves out the planets (counting them per system), rounds the numbers (positions to 7 decimals of a degree, parallax to 0.0001 mas, proper motion to 0.001 mas/yr, radial velocity to 0.001 km/s, magnitude to 0.01), keeps the object type without the catalogue's "?" (type not certain), and names each system: a well-known name from the short list in the file, or the catalogue name with Greek letters spelled out (so "eps Eri" becomes "Epsilon Eri").

Afterwards, run `node tests/page-check.mjs index.html --fix-fingerprints`, because the script block changed and its fingerprint in the security policy must change too.
