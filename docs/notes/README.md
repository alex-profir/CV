# Notes

Why each area of the site is built as it is: the choices, what else was weighed, and the facts and
measurements behind them. The specs say what the site must do; the notes don't. Where a note and a
spec disagree, the spec is right.

Each folder is an area, named as its spec is (`docs/notes/terminal/` goes with
`specs/terminal.md`):

- `research.md`: numbered decisions, `R1`, `R2` and so on. A number is never reused or changed.
- `data-model.md`: the data the area holds, and its rules.
- `contracts/`: what other code, checks and tests rely on, such as commands, output and markup.

Code comments cite them by area. `terminal research R10` is R10 in
[terminal/research.md](terminal/research.md), and `terminal contracts/site.md` is
[that file](terminal/contracts/site.md). Within an area's notes, `research R10` or `R10` alone is
that area's own.

Notes are dated records. An "Amended" line says what changed since and when.
