// The theme picker (012-settings design D01 to D05, wireframes The picker,
// contracts/settings-app.md Appearance): a radio group named Theme of the
// five presets, each a thumbnail and a name. A thumbnail is the preset's
// wallpaper, its two glows at their start places, with a small window in its
// accent and a dock pill; it never moves. Its colours are the preset's own
// tokens, under `data-palette` on the thumbnail. The selected one has a ring,
// a check and a bold name, never the colour alone (FR-014).
import { CHOICES } from '../../settings/core.ts';
import type { Palette } from '../../settings/core.ts';
import { fill } from '../../site-text.ts';
import { useRoving } from './Choices.tsx';
import { SettingsGlyph } from './Glyphs.tsx';
import { host, settingsStore, useSettings } from './lent.ts';
import { settingsText } from './settings-text.ts';

// A preset chosen: kept, applied (the CSS moves every colour together) and
// announced once, as the change starts (FR-025).
export function choosePalette(palette: Palette): void {
  if (settingsStore().get().palette === palette) return;
  settingsStore().set({ palette });
  host().announce(fill(settingsText.announceTheme, { name: settingsText.presets[palette] }));
}

export function Picker() {
  const { palette } = useSettings();
  const presets = CHOICES.palette;
  const { onKeyDown, ref } = useRoving(presets.length, (index) => choosePalette(presets[index]!));
  return (
    <div className="settings-presets" role="radiogroup" aria-labelledby="settings-theme-label" aria-describedby="settings-theme-hint" data-req="012-settings-FR-010 012-settings-FR-014 012-settings-FR-015">
      {presets.map((preset, index) => (
        <button key={preset} ref={ref(index)} type="button" role="radio" className="settings-preset" aria-checked={preset === palette} tabIndex={preset === palette ? 0 : -1} data-req="012-settings-FR-010 012-settings-FR-014 012-settings-FR-015" onClick={() => choosePalette(preset)} onKeyDown={(event) => onKeyDown(event, index)}>
          <span className="settings-thumb" data-palette={preset} aria-hidden="true">
            <span className="settings-thumb-window">
              <span className="settings-thumb-bar" />
              <span className="settings-thumb-line" data-accent="" />
              <span className="settings-thumb-line" />
            </span>
            <span className="settings-thumb-dock" />
            <span className="settings-check">
              <SettingsGlyph name="check" />
            </span>
          </span>
          <span className="settings-preset-name">{settingsText.presets[preset]}</span>
        </button>
      ))}
    </div>
  );
}
