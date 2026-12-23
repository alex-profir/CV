// Appearance (design/settings/wireframes.md, settings contracts/settings-app.md):
// the theme picker, then the Moving wallpaper switch. When the wallpaper
// can't move the switch shows off, dimmed, and one line says why; the
// visitor's own choice is kept, so the movement returns with what allows it
// (SETTINGS-030, SETTINGS-039, SETTINGS-040).
import { Glyph } from '../files/Glyphs.tsx';
import { Picker } from './Picker.tsx';
import { settingsStore, useMedia, useRootData, useSettings } from './lent.ts';
import { settingsText } from './settings-text.ts';

// Why the wallpaper can't move, or null when it can.
export function useWallpaperReason(): string | null {
  const { motion } = useSettings();
  const systemReduces = useMedia('(prefers-reduced-motion: reduce)');
  const unavailable = useRootData('wallpaperAvailable') === 'false';
  if (systemReduces || motion === 'reduce') return settingsText.reasons.motion;
  if (unavailable || !('gpu' in navigator)) return settingsText.reasons.graphics;
  return null;
}

export function Appearance() {
  const { wallpaper } = useSettings();
  const reason = useWallpaperReason();
  const on = reason === null && wallpaper === 'moving';
  const toggle = () => {
    if (reason === null) settingsStore().set({ wallpaper: wallpaper === 'moving' ? 'still' : 'moving' });
  };
  return (
    <>
      <div className="settings-field">
        <span className="settings-label" id="settings-theme-label">
          {settingsText.theme}
        </span>
        <p className="settings-hint" id="settings-theme-hint">
          {settingsText.themeHint}
        </p>
        <Picker />
      </div>
      <hr className="settings-rule" />
      <div className="settings-field">
        <div className="settings-row">
          <div>
            <span className="settings-label" id="settings-wallpaper-label">
              {settingsText.wallpaper}
            </span>
            <p className="settings-hint" id="settings-wallpaper-hint">
              {settingsText.wallpaperHint}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            className="settings-switch"
            aria-checked={on}
            aria-disabled={reason !== null}
            aria-labelledby="settings-wallpaper-label"
            aria-describedby={reason === null ? 'settings-wallpaper-hint' : 'settings-wallpaper-reason'}
            data-req="SETTINGS-030 SETTINGS-039 SETTINGS-040"
            onClick={toggle}
          />
        </div>
        {reason !== null && (
          <p className="settings-reason" id="settings-wallpaper-reason" data-req="SETTINGS-039 SETTINGS-040">
            <Glyph name="info" />
            {reason}
          </p>
        )}
      </div>
    </>
  );
}
