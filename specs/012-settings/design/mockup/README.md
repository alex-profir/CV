# Interim local mockup: Settings

One static page per state of [../wireframes.md](../wireframes.md), under the constitution's interim
provision on local mockups. `build.mjs` opens the real built site, turns Files' window into the
Settings window as the feature would render it, fills in each state and saves the page with no
scripts, beside `assets/` (the site's own style sheets and fonts). `mockup.css` holds what Settings
adds, in site tokens and the proposed ones of [../README.md](../README.md#proposed-tokens). The
presets are applied the way the feature will apply them: by setting the swapped colour tokens.

To rebuild: `npm run build`, then `node specs/012-settings/design/mockup/build.mjs`. It writes the
pages here and the PNGs to [../exports/](../exports/).
