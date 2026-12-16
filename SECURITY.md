# Security

Nearby Stars in 3D draws a fixed list of stars on a canvas. It has no text box, takes no files and talks to no server.

## What it protects against

- **Code running that shouldn't.** The Content Security Policy (line 5 of `index.html`) lets only the page's own script and style block run, matched by SHA-256 fingerprint, and `require-trusted-types-for 'script'` makes Chrome and Edge refuse to turn text into HTML. The script writes text only with `.textContent` and the canvas's `fillText`, never as HTML, and uses no `eval`. The star names come from the built-in data, not from the user. `npm test` checks all of this.
- **Data leaving the device.** `default-src 'none'` blocks every request and `form-action 'none'` blocks forms. The page has no links in the map, no fonts, images or scripts from elsewhere. The browser tests check that the only request is for the page itself.
- **Things left behind.** Nothing is saved: no storage, cookies, downloads or clipboard. The view and time are not put in the address bar.
- **Freezing a weak device.** 477 dots, drawn only when something changes, with the canvas at most twice the screen's pixel size. Play advances 200 years a frame and stops at the end. The browser tests measure about 5 ms per frame with the processor slowed 6 times.
- **Unwanted permissions.** No WebGL, Web Audio, sensors, location, camera, storage or clipboard. It works in iPhone Lockdown Mode.
- **Changed data or dependencies.** The source catalogue is pinned by SHA-256 fingerprint, checked by `tools/build.py` and `npm test`, and every number in the page is checked against it. The page has no dependencies. The test tool (Playwright) is pinned to an exact version with an integrity hash in `package-lock.json`; the GitHub workflow pins its actions to commit SHAs, with read-only permissions.

## What it can't protect against

- **Wrong or incomplete science.** The map is only as good as the catalogue and the straight-line model; the README lists the limits. Don't use it for navigation or research.
- **The browser and everything with power over it:** extensions, a compromised computer.
- **A changed copy.** Someone could host a modified `index.html`. Compare it with the one in this repository.
- **Framing.** GitHub Pages can't send the header that forbids other sites from showing the page in a frame. A framing site could only show the same star map.

## Reporting a problem

Please report security problems privately. On GitHub, open this repository's **Security** tab and choose **Report a vulnerability**. If that option isn't there, open an issue asking for a private contact, and leave out the details of the problem.
