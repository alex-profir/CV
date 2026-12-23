# Design tokens
prefix: TOKENS
code: packages/tokens, tools/token-check

The design values every page, app and shell reads: colors, typography, spacing, radii and shadows
from Penpot, and motion from one file in the repository. A check proves that both sources are valid
and that no style or component writes a design value out.

**Shells**: neither shows anything of it, as it has no screen of its own. Both shells and `/cv` read
the tokens.

**Offline**: the check runs in full without a network and never contacts Penpot (TOKENS-041). Only
exporting from Penpot needs Penpot, and that happens outside the check.

## The token export

### TOKENS-001 Tokens kept as Penpot exports them
All design tokens of the kinds Penpot can hold (color, typography, spacing, radii and shadows) MUST
be defined in the site's Penpot file and committed to the repository as Penpot exports them,
unchanged. Motion is the one exception (TOKENS-008). When Penpot can't be reached, the export MAY be
written by hand, in exactly the form Penpot exports; it MUST then be imported into the site's Penpot
file and exported again once Penpot can be reached.

### TOKENS-002 One export updates the tokens
Updating the tokens held in Penpot MUST take one export from Penpot that replaces the committed
export. Other files MUST NOT need a hand edit for the new tokens to reach code.

### TOKENS-003 Export imports back unchanged
The committed export MUST be importable back into Penpot and give the same tokens, sets and themes,
with the same names, types, values, descriptions and set order. Non-ASCII characters in a
description MUST be accepted and kept exactly.

### TOKENS-004 Every theme has group and sets
The export MUST hold at least one theme. Every theme MUST belong to a theme group and enable at
least one set, and the check MUST report a theme that doesn't. It MUST also report an export that
holds no theme.

### TOKENS-005 Derived output never edited by hand
Anything the project derives from the two token sources for code to read MUST be produced from them
by the project and never edited by hand. If derived output is kept in the repository, the check MUST
report it when it doesn't match its sources.

### TOKENS-006 Starter tokens for every category
The tokens MUST start with placeholder values covering every category: color, typography, spacing,
radii and shadows in the export, and at least one duration and one easing curve in the motion token
source. The export MUST include at least one color with transparency, one token that refers to
another, one typography token that combines several values, one shadow, and one breakpoint
(TOKENS-052). Placeholder font families MUST NOT name an Apple font or the operating system's
interface font.

### TOKENS-007 Starter tokens made in Penpot
The starter tokens in the export MUST be made in the site's Penpot file and exported from it, not
written by hand.

## The motion token source

### TOKENS-008 Motion tokens live outside Penpot
Motion tokens (durations and easing curves) MUST live in one motion token source in the repository,
outside Penpot, because Penpot has no token type for them.

### TOKENS-042 Only durations and easing curves
The motion token source MUST hold only durations and easing curves, the token types Penpot doesn't
support. The check MUST report any other type there, such as a color or a spacing value, as
belonging in Penpot.

### TOKENS-043 Motion source in the export's format
The motion token source MUST use the same format as the Penpot export, with the format's own types
for durations and easing curves, so its tokens can move into Penpot under the same names once Penpot
supports those types.

### TOKENS-044 Export rules apply to motion
The check MUST apply the export's rules to the motion token source too: themes and sets (TOKENS-004,
TOKENS-011, TOKENS-012, TOKENS-017, TOKENS-018), references (TOKENS-009, TOKENS-010, TOKENS-015),
duplicate names (TOKENS-016) and names code can use (TOKENS-020 to TOKENS-022).

### TOKENS-045 Valid durations and easing curves
The check MUST report a duration that isn't zero or a positive length of time, and an easing curve
that isn't four numbers whose first and third are between 0 and 1.

### TOKENS-046 No references between the sources
Motion tokens MUST refer only to other motion tokens, and tokens in the export MUST NOT refer to
motion tokens. The check MUST report every reference between the two sources.

### TOKENS-047 Each name in one source only
A token name MUST be defined in only one of the two sources. The check MUST report a name defined in
both, and TOKENS-021 and TOKENS-022 MUST apply across both sources.

### TOKENS-048 Themes span both sources
Themes MUST span both sources: a theme with the same group and name in both is one theme, and
TOKENS-023 MUST apply to every combination across both sources.

### TOKENS-049 Motion read like any token
Code MUST read motion tokens exactly as it reads tokens from the export, through the same
description (TOKENS-025), and MUST NOT depend on which source a token comes from. Moving a token
between the sources under the same name MUST NOT require changing code that reads it.

### TOKENS-050 One edit changes a motion value
Changing a motion value MUST take one edit, in the motion token source. Other files MUST NOT need a
hand edit for code to read the new value.

## Checking the export

### TOKENS-009 References to missing tokens
The check MUST report every token that refers to a token that doesn't exist. References MUST be
resolved for each combination of themes that can be active together (exactly one theme from every
theme group, as in TOKENS-023), using only the sets those themes enable, and a failure MUST name the
combination.

### TOKENS-010 Reference loops reported once
The check MUST report every reference loop once, listing every token in the loop in order. Tokens
that only depend on the loop MUST NOT be reported again.

### TOKENS-011 Themes that enable missing sets
The check MUST report every theme that enables a set the export doesn't contain.

### TOKENS-012 Sets no theme enables
The check MUST report every set that no theme enables.

### TOKENS-013 Only what Penpot supports
The check MUST report every token in the export whose type Penpot doesn't support, and any other
content Penpot doesn't write in an export. The types Penpot supports are color, dimension, spacing,
sizing, border radius, border width, opacity, rotation, number, font families, font sizes, font
weights, letter spacing, text case, text decoration, typography and shadow.

### TOKENS-014 Values valid for their type
The check MUST report every token in the export whose value, once references are resolved, is not a
value Penpot accepts for its type, such as a color token that resolves to a length.

### TOKENS-015 References in composites and arithmetic
The check MUST resolve and check references wherever Penpot allows them, including inside composite
values, such as typography and shadow, and inside arithmetic.

### TOKENS-016 Names repeated in one set
The check MUST report a token name defined more than once in the same set, naming every occurrence.

### TOKENS-017 The later set wins
When a theme enables several sets that define the same token name, the definition from the set later
in the set order MUST win. The check MUST accept this, and MUST report it when the definitions have
different types.

### TOKENS-018 Empty sets accepted
The check MUST accept an empty set.

### TOKENS-019 Transparent colors kept unchanged
The check MUST accept colors with transparency in every form Penpot accepts, and code MUST read the
transparency unchanged.

## Names code can use

### TOKENS-020 Characters allowed in names
The check MUST report every token name with a part (the text between dots) that is empty or contains
characters other than ASCII letters, digits, hyphens and underscores.

### TOKENS-021 Names code reads the same
The check MUST report token names that code would read as the same name: names that differ only in
letter case, or only in which separator (dot, hyphen or underscore) joins their parts.

### TOKENS-022 Token and group sharing a name
The check MUST report every name that is both a token and a group of other tokens, such as
`color.primary` alongside `color.primary.light`.

## Themes

### TOKENS-023 Same tokens in every theme combination
Every combination of themes that can be active together (exactly one theme from every theme group)
MUST resolve the same token names, each with the same type. The check MUST report every name that is
missing from a combination or has a different type there, naming the combination. A theme reported
under TOKENS-004 takes no part in these combinations, nor in TOKENS-054's active themes.

### TOKENS-024 New themes need no code change
Adding a theme MUST NOT require any change to code that reads tokens.

### TOKENS-054 One active theme per group
Until theme switching exists, the site MUST use the themes the export marks as active. Every theme
group MUST have exactly one active theme, and a group that appears in both sources MUST have the
same active theme in both. The check MUST report a group with no active theme, with more than one,
or whose active theme differs between the sources. The derived output MUST hold the values of every
theme, not only the active ones.

## Reading tokens from code

### TOKENS-025 Description of every name and type
The project MUST give code a description of every token's name and type, produced from both token
sources, so the description and the sources can't disagree.

### TOKENS-026 Unknown token names fail
The project's checks MUST fail before merge when a style or a component reads a name in the token
namespace (TOKENS-051) that the description doesn't define, and MUST name the token and the
location.

### TOKENS-058 Token types not matched to settings
The check MUST NOT compare a token's type with the setting it is used in. A token the description
defines is accepted in any setting, such as a color token used as a padding. The types in the
description serve the theme checks (TOKENS-023) and code's own type checking.

### TOKENS-051 Namespace reserved for tokens
Code MUST read tokens under a namespace reserved for them. Styles and components MAY define their
own local variables outside that namespace, and a local variable's value is checked like any other
style value (TOKENS-027). The check MUST report a local variable defined inside the token namespace.

### TOKENS-052 Breakpoints come from tokens
Code MUST be able to use tokens as breakpoints in screen-size conditions, the widths where a layout
changes, including where styles can't read a variable. Breakpoints MUST come from tokens like any
other length, and TOKENS-026 MUST apply to them.

## Literal design values

### TOKENS-027 Written-out design values reported
The check MUST report every literal design value in the site's styles and components: a color, a
length, a font family, a shadow, a duration or an easing curve written out instead of read from a
token. A length is a value in absolute or font-relative units, such as pixels, rems or ems,
including a breakpoint in a screen-size condition. Each report MUST give the file, the line, the
value and its kind. A written-out shadow MUST be reported once, as a shadow, not once for each
length and color in it.

### TOKENS-028 Where styles are searched
Styles and components MUST include style sheets, style blocks, inline styles, and style values set
in component markup or component code, such as an icon's fill color. The width and height attributes
of an embedded image, video, canvas or frame are not style values: they give the media's own size,
so the page can keep its space while it loads, and the check MUST NOT report them. A size set
through such an element's styles is checked as usual.

### TOKENS-029 Neutral values allowed
The check MUST NOT report neutral values: zero in any unit, `inherit`, `initial`, `unset`, `revert`,
the current text color, `transparent`, `none` and `auto`, and system color keywords where TOKENS-056
allows them. It MUST NOT report percentages, viewport-relative units, grid fractions or plain
numbers, except as TOKENS-053 says.

### TOKENS-030 Built-in scales and palettes reported
The check MUST report a design value taken from a styling tool's built-in scale or palette, rather
than from the tokens, as a literal.

### TOKENS-031 Fallbacks of token references checked
The check MUST report a literal design value used as the fallback of a token reference.

### TOKENS-032 Values in comments ignored
The check MUST NOT report values inside comments.

### TOKENS-053 Plain numbers used as lengths
The check MUST report a plain number other than zero, in a setting that takes a length or a duration
and treats a plain number as pixels or milliseconds, as a literal length or duration. It MUST NOT
report plain numbers in other settings, such as line-height ratios, font weights, opacity and layer
order, or in the geometry of a drawing (TOKENS-055).

### TOKENS-055 Geometry of drawings ignored
In a vector drawing in component markup, the check MUST NOT report the drawing's geometry:
coordinates, path data, the drawing area, and shape sizes in drawing units, such as a circle's
radius. It MUST check the drawing's colors, its stroke width and its displayed size like any other
style value.

### TOKENS-056 System colors in forced colors only
The check MUST NOT report a system color keyword (a color the browser takes from the visitor's
operating system settings, such as `Canvas`, `CanvasText` or `Highlight`) inside a condition that
applies only when forced colors are active. It MUST report a system color keyword anywhere else as a
literal color. Other values inside such a condition MUST be checked as usual.

### TOKENS-057 No way to skip the check
Site files MUST NOT be able to make the check skip a literal design value. A comment or marker
asking it to skip a line, a block or a file MUST have no effect. The only values and files exempt
from the check are those this spec lists (TOKENS-028, TOKENS-029, TOKENS-033, TOKENS-053,
TOKENS-055, TOKENS-056), and changing that list is a change to this spec.

### TOKENS-033 Files the check searches
The check MUST search the files that make up the site, and MUST NOT search specs, documentation,
tests, test fixtures, the token export, the motion token source, output derived from them, the
project's own tooling, third-party code, generated files, image and font files (including standalone
vector images) or version-control data. Any other file MUST count as a site file, so a new file is
searched rather than missed.

## Report

### TOKENS-034 Every problem in one run
The check MUST report every problem it finds in a single run, not stop at the first one. A file that
can't be read MUST NOT stop the checks that don't need it.

### TOKENS-035 What each problem states
Each problem MUST state the file, the token path (or, for site files, the line), and what is wrong.
A problem that applies to one theme or combination MUST name it. A syntax problem MUST give the line
and column where reading failed.

### TOKENS-036 Summary after every run
Every run MUST end with a summary giving the token files checked, the number of sets, themes and
tokens in each source, the number of site files searched for literal values, the number of problems
of each type, and any checks that could not run. A passing run MUST say that both token sources are
valid and no literal design values were found.

The types of problem are: unreadable file, missing file, unsupported content, invalid value, missing
reference, reference loop, reference between sources, missing set, unused set, theme without sets,
theme without a group, invalid active themes, duplicate token (in one set, or in both sources),
token in the wrong source, conflicting types, unusable name, name collision, token used as a group,
theme mismatch, stale derived output, unknown token, local variable in the token namespace, and
literal design value.

### TOKENS-037 Same files, same report
Two runs over the same files MUST produce the same report, with problems listed in the same order.

### TOKENS-038 Missing source fails the check
The check MUST report a problem when the export or the motion token source is missing, and MUST fail
when it reports at least one problem.

## Running

### TOKENS-039 Required on every pull request
The check MUST run on every pull request. When it fails, the pull request MUST NOT be mergeable,
under the same repository rules as the requirement traceability check.

### TOKENS-040 One command to run locally
The owner MUST be able to run the check locally with one command. Over the same files, it MUST give
the same result and the same report as the pull-request run.

### TOKENS-041 No network requests
The check MUST make no network requests, and MUST never contact Penpot.

### TOKENS-059 Finished within 10 seconds
The check MUST finish in under 10 seconds on the owner's machine for the whole repository.
