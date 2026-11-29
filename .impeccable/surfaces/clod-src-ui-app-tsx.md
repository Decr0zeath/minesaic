---
version: 1
slug: "clod-src-ui-app-tsx"
primary_target: "clod/src/ui/App.tsx"
related_targets: ["clod/index.html"]
---

# Game screen (prototype in clod/)

**Scope:** the single game screen of Claude's prototype in `clod/`: board, clue margins, floss key and tools, and the new-puzzle settings. Visitor mode: Operate (the player completes a task: solving the board).

**Audience and job:** the developer, playing and testing their own design. Long sessions on a 50×50 board: read numbers and margin runs, reveal safe cells, paint mines with a color. Test the open rules (colors, difficulty, mine reveal, wrong paint) by switching settings.

**Constraints:** desktop first; phones get a scrollable, zoomable board with tap controls. Color is never the only signal. Must not feel generic, over-decorated, hard to read or fiddly (the developer named all four).

**Unresolved:** the open rules in `MINESAIC_SPEC.md` stay switchable settings.

**Decided (2026-11-29):** the developer accepted the phone fallback for this prototype ("no need to create for phones, this is only prototype"): a scrolling board with sticky clue margins, zoom and a bottom tool dock. Phone play for the real game is still spec open decision #5.

## Direction contract

THESIS: The board is a printed cross-stitch chart: each mine color is a floss with its own symbol, and heavy rules every 10 cells make a 50-cell line countable at a glance. It refuses the grey bevelled Minesweeper tile and the pastel puzzle-app card grid.

OWN-WORLD: Near-white chart paper on a pale grey table ground; charcoal ink for the header band, text and the 10-cell heavy rules; fine grey cell lines. Unworked (hidden) cells are a light fabric tint, revealed cells are clean paper. Four saturated flosses (red, navy, green, violet), each paired with ● ▲ ■ ◆, painted as flat fills with the symbol printed on every stitched cell. Ruled tables, square-cornered segmented controls, 1px ink borders. Atkinson Hyperlegible Next for UI, Atkinson Hyperlegible Mono for every numeral.

STORY: The player reads runs in the margins and colored numbers on the chart, reveals cells they know are safe, and stitches cells they know are mines with the selected floss. The floss key shows how many stitches of each color remain. Finishing the chart lifts the grid, numbers and margins away, leaving the stitched picture.

FIRST VIEWPORT: A 64px charcoal header band: name, puzzle facts (picture, size, colors, seed), and New puzzle alone at the far right. Left: the chart, column runs above, row runs at left, the 50×50 board with heavy rules every 10 cells extending into the margins, about 13px cells at 1440×900. Right column, 360px: Reveal / Stitch toggle, the floss key as a ruled table (symbol swatch, name, stitches left; the selected row inverted in charcoal), mistakes, then the puzzle settings below. The primary action is acting on the board.

FORM: Cross-stitch chart, rank 1 of 7 on my grounded list (taken as the pick card); seed:ed912da57a2e76bd. Signature move: the floss key is the palette, and its symbols print on every stitched cell and beside every margin run, so color is never the only signal.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
