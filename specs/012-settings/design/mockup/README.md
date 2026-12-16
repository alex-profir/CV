# Interim local mockup: Settings

One static page per state of [../wireframes.md](../wireframes.md), under the constitution's interim
provision on local mockups. `build.mjs` opens the real built site, turns Files' window into the
Settings window as the feature would render it, fills in each state and saves the page with no
scripts, beside `assets/` (the site's own style sheets and fonts). `mockup.css` holds what Settings
adds, in site tokens and the proposed ones of [../README.md](../README.md#proposed-tokens). The
presets are read from the tokens (`packages/tokens/src/tokens.generated.ts`) and applied the way the
feature applies them: by setting the swapped colour tokens. Settings' dock item, home-screen icon and
site-menu item are the site's own; the script adds them only to a site that lacks them.

To rebuild: `npm run build`, then `node specs/012-settings/design/mockup/build.mjs`. It writes the
pages here and the PNGs to [../exports/](../exports/).
