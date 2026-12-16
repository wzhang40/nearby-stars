# Sources

The original data the page is built from, kept here so that building and checking work offline and can be repeated exactly. `tests/page.test.mjs` and `tools/build.py` check the SHA-256 fingerprint below.

| File | What | From | SHA-256 |
| --- | --- | --- | --- |
| `10pc-sample.csv` | The 10 parsec sample, table A.1 (562 rows: 477 stars, white dwarfs and brown dwarfs, and 85 planets, in 354 systems), in the CSV format of the catalogue's own website | github.com/ri-nath/10pc3d, `data/10pc_sample_raw.csv`, downloaded from raw.githubusercontent.com on 16 December 2026 | a46505bb42d43011a51f411bb319e6089baaa552a491bda87157d9169ddadb1a |

## Why a copy from GitHub, and how it was checked

The catalogue's official homes (CDS in Strasbourg, gruze.org/10pc) could not be reached from this project's build computer. Three copies were found on GitHub. Two were the same version (one differed only in a few comment characters); one was an older version. The file used here was compared, value by value, with the official VizieR table J/A+A/650/A201 (updated 6 February 2023), read through the VizieR mirror at vizier.idia.ac.za on 16 December 2026: all 562 rows, and all 5,058 compared values (RA, Dec, epoch, parallax, both proper motions, radial velocity, G and V magnitudes), as well as every object name, type and system number, were equal. The other copy (github.com/adamarthurryan/orbital) was an earlier version, with an older position for GJ 644 A.

## Terms

The catalogue was published with: C. Reylé et al., "The 10 parsec sample in the Gaia era", Astronomy & Astrophysics 650, A201 (2021), doi:10.1051/0004-6361/202140985, an open-access article under the Creative Commons Attribution 4.0 licence. CDS asks that the original authors be cited. Most of the positions and motions come from Gaia (ESA/Gaia/DPAC). This project cites the authors, uses only the catalogue's facts, and says what it changed (rounding, and names added in `tools/build.py`). This is a description, not legal advice.
