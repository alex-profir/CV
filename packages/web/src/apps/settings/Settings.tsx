// Settings' window (design/settings/wireframes.md, settings contracts/settings-app.md The
// window): four sections in order (SETTINGS-003). On a desktop a sidebar of
// buttons, the current one marked, and the section beside it; on a phone a
// grouped list first, each section full screen with a Back row. Opening
// focuses the section's heading, or the list's first row on a phone.
import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { mayTakeFocus } from '../../os/mount-focus.ts';
import { Glyph } from '../files/Glyphs.tsx';
import { About } from './About.tsx';
import { Accessibility } from './Accessibility.tsx';
import { Appearance } from './Appearance.tsx';
import { Data } from './Data.tsx';
import { SettingsGlyph } from './Glyphs.tsx';
import type { SettingsProps } from './host.ts';
import { settingsText } from './settings-text.ts';

const SECTIONS = ['appearance', 'accessibility', 'data', 'about'] as const;
type Section = (typeof SECTIONS)[number];

const CONTENT: Record<Section, ComponentType> = { appearance: Appearance, accessibility: Accessibility, data: Data, about: About };

function Panel({ section, focus }: { section: Section; focus: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) heading.current?.focus();
  }, [section, focus]);
  const Content = CONTENT[section];
  return (
    <section className="settings-panel" aria-labelledby="settings-heading">
      <h2 id="settings-heading" ref={heading} tabIndex={-1} data-focus-first="">
        {settingsText.sections[section]}
      </h2>
      <Content />
    </section>
  );
}

export function Settings({ shell }: SettingsProps) {
  const [section, setSection] = useState<Section | null>(null);
  // Whether the visitor moved: the first heading is focused by the shell.
  const [moved, setMoved] = useState(false);
  const left = useRef<Section | null>(null);
  const rows = useRef<Partial<Record<Section, HTMLButtonElement | null>>>({});
  const root = useRef<HTMLDivElement>(null);
  // Focus on the first heading, or the list's first row on a phone, once
  // Settings has loaded, when the shell left it in Settings' window or view:
  // on a first open the shell focuses the title before the bundle is there
  // (SETTINGS-070, settings contracts/settings-app.md Focus). A window behind, after a
  // reload, leaves focus alone (SETTINGS-075).
  useEffect(() => {
    if (mayTakeFocus(root.current)) root.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus();
  }, []);
  const go = (next: Section | null) => {
    left.current = section;
    setMoved(true);
    setSection(next);
  };
  // Back on a phone puts focus on the row of the section left.
  useEffect(() => {
    if (shell === 'mobile' && section === null && moved && left.current !== null) rows.current[left.current]?.focus();
  }, [shell, section, moved]);
  if (shell === 'desktop') {
    const current = section ?? 'appearance';
    return (
      <div ref={root} className="files settings" data-shell="desktop" data-req="SETTINGS-001 SETTINGS-073">
        <div className="settings-body">
          <nav className="settings-nav" aria-label={settingsText.label} data-req="SETTINGS-003">
            {SECTIONS.map((name) => (
              <button key={name} type="button" aria-current={name === current ? 'page' : undefined} onClick={() => go(name)}>
                <SettingsGlyph name={name} />
                {settingsText.sections[name]}
              </button>
            ))}
          </nav>
          <Panel section={current} focus={moved} />
        </div>
      </div>
    );
  }
  return (
    <div ref={root} className="files settings" data-shell="mobile" data-req="SETTINGS-001 SETTINGS-073">
      {/* The section scrolls inside the root, so a dialog's layer stays on the visible panel (SETTINGS-073). */}
      <div className="settings-scroll">
        {section === null ? (
          <nav className="settings-groups" aria-label={settingsText.label} data-req="SETTINGS-003">
            {SECTIONS.map((name, index) => (
              <button key={name} ref={(row) => void (rows.current[name] = row)} type="button" className="settings-group-row" data-focus-first={index === 0 ? '' : undefined} onClick={() => go(name)}>
                <SettingsGlyph name={name} className="settings-lead" />
                <span className="settings-group-label">{settingsText.sections[name]}</span>
                <SettingsGlyph name="chevron" className="settings-chevron" />
              </button>
            ))}
          </nav>
        ) : (
          <>
            <button type="button" className="settings-back" onClick={() => go(null)}>
              <Glyph name="back" />
              {settingsText.back}
            </button>
            <Panel section={section} focus />
          </>
        )}
      </div>
    </div>
  );
}
