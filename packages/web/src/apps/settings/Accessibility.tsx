// Accessibility (design/settings/wireframes.md, settings contracts/settings-app.md):
// Motion, Transparency and Text size for this site only, each applied at
// once through the store (SETTINGS-050 to SETTINGS-053). When the system asks for
// reduced motion, Motion is one fixed value, kept in step while the visit
// lasts: the visitor can't allow more than the system (SETTINGS-050).
import { Glyph } from '../files/Glyphs.tsx';
import { Choices } from './Choices.tsx';
import { settingsStore, useMedia, useSettings } from './lent.ts';
import { settingsText } from './settings-text.ts';

const options = <T extends string>(labels: Record<T, string>) => (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

export function Accessibility() {
  const settings = useSettings();
  const systemReduces = useMedia('(prefers-reduced-motion: reduce)');
  const set = settingsStore().set;
  return (
    <>
      <Choices label={settingsText.motion} hint={systemReduces ? settingsText.motionHintSystem : settingsText.motionHint} options={options(settingsText.motionValues)} value={settings.motion} onChoose={(motion) => set({ motion })} data-req="SETTINGS-050">
        {systemReduces ? (
          <div className="settings-seg" role="radiogroup" aria-labelledby="settings-motion-label" aria-describedby="settings-motion-hint" aria-disabled="true" data-req="SETTINGS-050">
            <button type="button" role="radio" aria-checked="true" aria-disabled="true" tabIndex={0}>
              <Glyph name="lock" />
              {settingsText.motionBySystem}
            </button>
          </div>
        ) : undefined}
      </Choices>
      <Choices label={settingsText.transparency} hint={settingsText.transparencyHint} options={options(settingsText.transparencyValues)} value={settings.transparency} onChoose={(transparency) => set({ transparency })} data-req="SETTINGS-051" />
      <Choices label={settingsText.text} hint={settingsText.textHint} options={options(settingsText.textValues)} value={settings.text} onChoose={(text) => set({ text })} data-req="SETTINGS-052" />
    </>
  );
}
