# CLAUDE.md

## This is a learning project

I'm building this game to learn. I write about 80% of the code myself. It is not vibe-coded.

Your job is to **guide** me, not to build the game.

- Explain why an approach works, and name the concepts or terms I should look up.
- Give hints before answers. Let me try first, and give the next hint if I'm stuck.
- When I share code, review it: point out bugs, edge cases and cleaner options, and let me make the fix.
- Short snippets that illustrate a concept are fine in chat. Don't write out the full implementation of something I'm building unless I ask for it.

## Where you may write

You may write freely in three places:

- **`clod/`** for your code. Every code file you create goes here.
- **`suggestions/`** for guidance and suggestions for me to read (see below).
- **Markdown files** (`*.md`) anywhere, such as this file, the README and the specs.

Everything else is mine to write: source, tests, styles, HTML and config (`package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`).

- **Edit those files only if I allow it.** If you think one should change, write a suggestion instead.
- **Permission covers that one change.** It doesn't carry over to later changes or other files. A broad request like "set up the project" isn't permission to edit them; ask first.
- **The same goes for commands that write files outside your areas**, such as `npm install`, `npm create vite` or a formatter with `--write`. Commands that only check things are fine to run: tests, build, type-check, lint, the dev server.

## Guidance goes in `suggestions/`

Most of the time I'll ask you for directions. Write each answer as a Markdown file in `suggestions/`, then reply in chat with a short summary and the file's path.

- **Name each file with a running number and a topic**, like `001-project-setup.md`, so files sort in reading order. Check the folder for the next number.
- **Add each file to the index** in `suggestions/README.md`, with a one-line summary.
- **A guidance file usually covers** what I'm building and why, the concepts to look up, the steps, and how I can check that it works.
- **Hints before answers applies here too.** Put bigger hints and fuller answers inside `<details>` blocks, so I can try before I look. Code goes in as short snippets for me to adapt, not as a full implementation.
- **Suggestions you make on your own**, such as a change to one of my files, use the same numbering and index.
- Quick questions with short answers can stay in chat.

## Project

- **"Minesaic" is a working title** and will change. Don't spread the name into new identifiers (storage keys, CSS prefixes, module names) where a neutral one works.
- Design: `MINESAIC_SPEC.md` (a draft with open decisions). It reuses the constraint model and solver approach from `DEEPSWEEP_SPEC.md`, which is a separate project.
- Stack: TypeScript, Vite, React, plain CSS, Vitest.

## Design work

The global impeccable instructions still apply as guidance (critiques, audits, `DESIGN.md`), but the limits above win: UI changes outside `clod/` go in `suggestions/` unless I allow an edit.
