// About (012-settings design D17, contracts/settings-app.md About): the
// site's name from the CV document, links to /cv and to the repository from
// the site's data, and the build the site is running, from `#os`. "Show
// specs" is in the window's title bar, as every app has it. Nothing here is
// written in the code (Constitution IV).
import { siteName } from '../../format/meta.ts';
import { fill } from '../../site-text.ts';
import { host } from './lent.ts';
import { settingsText } from './settings-text.ts';

const words = settingsText.about;
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function About() {
  const { resume, siteData } = host();
  const [hash, day] = (document.getElementById('os')?.dataset['build'] ?? '').split(' ');
  const repository = siteData.repository;
  return (
    <dl className="settings-about" data-req="012-settings-FR-004">
      <dt>{words.site}</dt>
      <dd className="settings-about-site">{siteName(resume)}</dd>
      <dt>{words.cv}</dt>
      <dd>
        <a href="/cv">{words.openCv}</a>
      </dd>
      {repository !== undefined && repository !== '' && (
        <>
          <dt>{words.repository}</dt>
          <dd>
            <a href={repository} rel="noreferrer">
              {words.source}
            </a>
          </dd>
        </>
      )}
      {hash !== undefined && hash !== '' && day !== undefined && (
        <>
          <dt>{words.build}</dt>
          <dd>
            <code>{fill(words.buildValue, { hash, date: DAY.format(new Date(day)) })}</code>
          </dd>
        </>
      )}
    </dl>
  );
}
