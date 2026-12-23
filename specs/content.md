# CV content
prefix: CONTENT
code: packages/content, tools/content-check

The one place every CV fact lives, the site's own data beside it, and the check that keeps both
valid and keeps CV facts from being written out anywhere else.

**Shells**: neither. It is not a UI feature: the pages and apps that show the CV read from it.

**Offline**: the content is part of the project, and the check works fully offline.

## The CV document

### CONTENT-001 One JSON Resume document
All CV data MUST live in one CV document that follows version 1.3.1 of the JSON Resume standard.

### CONTENT-002 The owner's real CV
The CV document MUST hold the owner's real CV, with at least these sections filled in: basics (name,
label, summary, location and profiles), work, education, skills, projects, languages and interests.

### CONTENT-003 Only details chosen for publishing
The CV document MUST hold only details the owner has chosen to publish. Of the owner's contact
details, it publishes the email address only. The phone number, the street address and a photo are
not published. A detail that isn't published MUST be left out, not kept as an empty value.

## The site data document

### CONTENT-004 A separate document for site data
Data the site needs, which the standard has no place for, MUST live in a separate site data
document, and never in the CV document. The site data document MUST hold no CV facts, only
references to CV entries and values that are the site's own.

### CONTENT-005 Written rules for site data
The site data document MUST have its own written rules that define every field it may contain, which
fields are required, and which values each accepts. A later feature that adds site data MUST add its
rules in the same change.

### CONTENT-006 References use the CV's own values
Site data MUST refer to a CV entry by a value the entry already carries in the CV document, such as
a project's name or a profile's network, so the CV document needs no extra field to be referred to.
Those values are the entry's identifying fields (CONTENT-014).

## Checking the CV document

### CONTENT-007 Validation against the official schema
The check MUST validate the CV document against the official JSON Resume schema for version 1.3.1.

### CONTENT-008 No fields outside the standard
The check MUST report a problem for every field, at any depth, that the standard does not define,
including where the official schema itself would accept unknown fields.

### CONTENT-009 Full and partial dates
The check MUST accept a date written as a year, a year and month, or a full date, and MUST report a
problem for any other form and for any date that does not exist.

### CONTENT-010 No end before its start
The check MUST report a problem for an entry whose end date is before its start date, comparing the
two at the precision they share.

### CONTENT-011 Ongoing entries
The check MUST accept an entry with a start date and no end date, as an ongoing entry.

### CONTENT-012 Countries, emails and web addresses
The check MUST report a problem for a country code that isn't a two-letter ISO 3166-1 code, an email
address that isn't well formed, and a URL that isn't an absolute web address. A well-formed email
address is one that a web browser's email field accepts. An absolute web address uses `http` or
`https` and names a host.

### CONTENT-013 Empty or missing sections
The check MUST accept an optional section that is empty or left out.

### CONTENT-014 No entry listed twice
The check MUST report a problem when a section lists the same entry more than once, and MUST name
the path of every occurrence. Entries are the same when their identifying fields match, and a
missing field MUST match only another missing field.

The identifying fields are:

- Profiles: network.
- Work and volunteer: organization name, position and start date.
- Education: institution, area, study type and start date.
- Projects, skills, interests and references: name.
- Languages: language.
- Awards, certificates and publications: title or name, and date (release date for publications).

### CONTENT-015 No stray spaces around text
The check MUST report a problem for a text value with leading or trailing spaces.

### CONTENT-016 No placeholder values
The check MUST report a problem for placeholder values: URLs on the `example.com`, `example.org` or
`example.net` domains, and the `meta` values copied from the JSON Resume sample CV.

### CONTENT-036 Newest entries first
In every dated section (work, volunteer, education, projects, awards, certificates and
publications), the check MUST report a problem for an entry out of order, naming the entry it should
come before. Entries are ordered newest first: ongoing entries first, then the others; within each
group, by start date (or the section's single date), latest first. Dates are compared at the
precision they share, and entries whose dates are equal at that precision may be in either order. An
entry with no date is not checked for order.

## Checking the site data document

### CONTENT-017 Site data follows its rules
The check MUST validate the site data document against its rules (CONTENT-005), and MUST report a
problem for every field the rules don't define.

### CONTENT-018 No reference to a missing entry
The check MUST report a problem for every reference from site data to a CV entry that doesn't exist,
naming the site data path, the value referred to and the kind of entry expected. An entry that lacks
an identifying field (CONTENT-014) can't be referred to by it, so such a reference MUST be reported
the same way.

### CONTENT-019 No ambiguous reference
The check MUST report a problem for a reference that matches more than one CV entry.

## Text

### CONTENT-020 Characters kept as written
Both documents MUST keep every character exactly as written, including non-ASCII characters. The
check MUST NOT report non-ASCII characters as problems.

### CONTENT-021 Encoding makes no difference
Wherever the check compares text (duplicates, references and key facts), text that differs only in
how the same characters are encoded MUST count as equal.

## Hardcoded CV facts

### CONTENT-022 Hardcoded key facts
The check MUST report every occurrence of a key CV fact written out in the files that make up the
site, including the site data document. Key facts are the owner's name, and their email and phone
when the CV document publishes them.

### CONTENT-023 Key facts come from the CV
The check MUST read the key facts from the CV document, so changing a fact there needs no other edit
for the check to follow it.

### CONTENT-024 Files left out of the search
The check MUST NOT search specs, documentation, tests, test fixtures, the CV document, the project's
own tooling, third-party code, generated files or version-control data. Documentation includes the
readme, the license files and the documentation folder. The tooling MUST be a fixed list, and any
other file counts as part of the site until it is added there, so a new file is searched rather than
missed.

### CONTENT-025 Key facts in any spelling
The check MUST match the name and email regardless of letter case, and MUST match the phone number
when its digits appear in the same order separated only by spaces, hyphens, dots or parentheses,
with or without the international prefix.

## Shape for code that reads the content

### CONTENT-026 A description of both documents
The content source MUST give code that reads it a description of the shape of both documents,
produced from the same rules the check uses, so the description and the check can't disagree. Every
field of the CV document MUST be described as possibly absent, as the standard makes all of them
optional, including the name.

### CONTENT-027 Misread fields fail before merge
The project's checks MUST fail before merge when code reads a field the description doesn't define,
or uses an optional field without handling its absence, and MUST name the field and the code
location.

## Report

### CONTENT-028 Every problem in one run
The check MUST report every problem it finds in a single run, not stop at the first one. A document
that can't be read MUST NOT stop the checks that don't need it.

### CONTENT-029 What each problem states
Each problem MUST state the document or file, the field path or the line, and what is wrong. A
syntax problem MUST give the line and column where reading failed.

### CONTENT-030 A summary ends every run
Every run MUST end with a summary giving the documents checked, the number of files searched for key
facts, the number of problems of each type, and any checks that could not run. A passing run MUST
say that both documents are valid and no key facts are hardcoded.

### CONTENT-031 The same report every time
Two runs over the same files MUST produce the same report, with problems listed in the same order.

### CONTENT-032 Missing documents and failure
The check MUST report a problem when either document, or the site data rules, is missing, and MUST
fail when it reports at least one problem.

## Running

### CONTENT-033 A failing check blocks the merge
The check MUST run on every pull request. When it fails, the pull request MUST NOT be mergeable,
under the same repository rules as the requirement traceability check (TRACE-025).

### CONTENT-034 One command, the same result locally
The owner MUST be able to run the check locally with one command. Over the same files, it MUST give
the same result and the same report as the pull-request run.

### CONTENT-035 No network requests
The check MUST make no network requests. It MUST NOT fetch the official schema or the address in the
CV document's `$schema` field.

### CONTENT-037 Done in under 10 seconds
The check MUST finish in under 10 seconds on the owner's machine for the whole repository.
