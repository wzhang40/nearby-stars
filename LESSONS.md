# Lessons

What building this taught, especially surprises and mistakes. Lessons marked **(general)** are also in https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

## Data

- **(general) Copies of a catalogue on GitHub can be different versions.** Three copies of the 10 parsec sample were found; one was an older release with a different position for GJ 644 A. Compare a copy with the official table (here through a VizieR mirror) before trusting it, and record which version it is.
- **(general) When the official host is blocked, a mirror may not be.** CDS Strasbourg was unreachable, but the VizieR mirror at vizier.idia.ac.za served the same table, which was enough to verify the copy value by value.
- **A published value has an epoch.** Barnard's Star is 5.963 light-years away at the catalogue epoch (2016), but 5.957 today, since it approaches at 110 km/s. The first distance test failed for this reason; it now compares like with like.

## Physics

- **(general) Move a pair as one body.** Moving each star of a double by its own measured motion (which includes its orbit) makes the pair fly apart over thousands of years; moving them with one shared velocity keeps them together.
- **Choose the leading star by mass, not list order.** Using the first-listed member (Proxima) for Alpha Centauri's motion gave a closest approach 1,000 years earlier than using Alpha Centauri A, which carries most of the mass.

## Testing

- **Firefox reports its own blocked favicon request as a console error.** With `default-src 'none'`, Firefox's automatic request for `/favicon.ico` is blocked (as intended) and logged as an error, which failed every Firefox test on the first GitHub run. The test now ignores that one message, as morse-code does.

- **(general) Faults put in on purpose show gaps.** Leaving out the light travel time passed every test at first, because its effect is tiny; a test that checks that exact term was added.
- **(general) The page's top-level functions are reachable from Playwright.** `const` and `function` at the top of a classic script are global, so a test can ask the page where it draws a star (`project(...)`) and click exactly there.
