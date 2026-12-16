// The token output as the site's scripts read it (012-settings research R4):
// only the active combination's values. The token output holds every
// combination (003 FR-054), five since the presets; the page reads one,
// through `tokenValue`, and the presets' other values reach it as CSS
// (palettes.generated.css). Without this the `os` script would carry the four
// other presets' every value.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';

const GENERATED = path.resolve(import.meta.dirname, '../../tokens/src/tokens.generated.ts');

export function activeTokens(): Plugin {
  return {
    name: 'cv:active-tokens',
    enforce: 'pre',
    async transform(_code, id) {
      if (path.resolve(id.split('?')[0]!) !== GENERATED) return null;
      const tokens = (await import(pathToFileURL(GENERATED).href)) as { tokenTypes: object; themeGroups: object; activeThemes: Record<string, string>; themeValues: Record<string, object> };
      const active = Object.entries(tokens.activeThemes)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([group, theme]) => `${group}/${theme}`)
        .join(' + ');
      const values = tokens.themeValues[active];
      if (values === undefined) throw new Error(`the token output has no active combination ${active}`);
      const code = [
        `export const tokenTypes = ${JSON.stringify(tokens.tokenTypes)};`,
        `export const themeGroups = ${JSON.stringify(tokens.themeGroups)};`,
        `export const activeThemes = ${JSON.stringify(tokens.activeThemes)};`,
        `export const themeValues = ${JSON.stringify({ [active]: values })};`,
      ].join('\n');
      return { code, map: null };
    },
  };
}
