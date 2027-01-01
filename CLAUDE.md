# Working rules for this repo

- Freely edit local files (code, config, file structure) without asking for confirmation first.
- **Commit and push at sensible checkpoints, not after every change** — use your own judgment and don't ask. Let small tweaks pile up locally and push them together once a piece of work is settled (e.g. a feature or a round of adjustments is done and checked). `main` is the live site (GitHub Pages), so a push publishes it.
- No need to create branches or open/merge PRs — everything goes directly to `main`.
- Each work's detail page is its own hand-tuned file, `works/<id>/index.html` — never regenerate them from a template or bulk-overwrite them. The header and footer are repeated in every page, so a menu or logo change has to be made in all of them.
- Adding a work: the user makes a folder in `works/` holding full-size files named `썸네일`, `1`, `2`, `3`… (shown in that order) and maybe a `설명.txt`, then asks for it to be built. Rename the folder to a lowercase-hyphen id, make web-sized copies for the page, move the sources and `설명.txt` into `works/<id>/original/` (git-ignored), write `index.html`, and add the entry to `projects.js`. Don't invent a year, role, or client; ask or leave it out.
- When the user asks for the form ("양식 줘"), paste the contents of `works/양식.txt` into the reply as a code block.
