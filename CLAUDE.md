# Framori: instructions for Claude

These three skill sets are installed on this machine. Use them on every request in this project.

## Superpowers ([obra/superpowers](https://github.com/obra/superpowers))
- Installed as the `superpowers@claude-plugins-official` plugin.
- Before acting on any request, check whether a superpowers skill applies, and if one does, invoke it first. Common cases:
  - `superpowers:brainstorming` before new features or design changes.
  - `superpowers:writing-plans`, then `superpowers:subagent-driven-development` or `superpowers:executing-plans`, for multi-step work.
  - `superpowers:systematic-debugging` for bugs.
  - `superpowers:test-driven-development` when writing code.
  - `superpowers:verification-before-completion` before saying work is done.
  - `superpowers:finishing-a-development-branch` before a merge or PR.
- Specs go in `docs/superpowers/specs/` and plans go in `docs/superpowers/plans/`. Plan run ledgers live in `.superpowers/sdd/`, which is git-ignored.

## Ponytail ([DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail))
- Installed as the `ponytail@ponytail` plugin. Use level **full** unless told otherwise.
- Make the smallest complete change: reuse what is already here (`frame/js/*` modules, existing CSS tokens), and add no framework, build step or npm dependency.
- End each reply with what was skipped or not checked.

## Graphify ([Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify))
- Installed as a user skill in `~/.claude/skills/graphify`.
- `/graphify` builds a knowledge graph of the project into `graphify-out/`.
- If `graphify-out/` exists, answer questions about the codebase's structure or file relationships with a graphify query first, then read files.

## Taste Skill ([Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill))
- Installed globally with `npx skills add Leonxlnx/taste-skill -g -a claude-code`, as the `design-taste-frontend` skill in `~/.claude/skills/design-taste-frontend`.
- Invoke it before any design work on the landing page (`index.html`), `credits.html` or the look of `/frame/`.
- Follow its whole run: deal the hero, palette and moments with its scripts, write the copy first, then build.
- Before you call the page done, run `copy-lint.mjs`, `consistency.mjs` and `gate.mjs`.
- Its scripts and kit are plain files, so they fit the no-build, no-npm rule. Copy only the assets the page uses.
- Colours, shapes and type come from the logo. Read `docs/brand/framori-logo-design-system.md` first and pass the logo's colours with `start.mjs brand`; don't deal a palette.

## Project rules
- Static site: plain HTML/CSS/ES modules. JSZip 3.10.1 from cdnjs is the only library, and only the tool page (`frame/`) loads it.
- `npm run check` and `npm test` must pass before a commit. Browser check pages are in `tests/browser/*.check.html`; they are for development only and are not copied to `dist/`.
- Never commit `.claude/` or `dist/`.
