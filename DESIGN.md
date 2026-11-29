---
name: Minesaic
description: Minesweeper and color nonograms on one 50x50 board, drawn as a printed cross-stitch chart. "Minesaic" is a working title.
colors:
  paper: "#fafaf8"
  table: "#ecedea"
  fabric: "#d5d9d3"
  tint: "#e2e5e0"
  ink: "#22262b"
  rule: "#3a3f45"
  line: "#b4b9be"
  muted: "#5d636a"
  on-ink-muted: "#c9cdd1"
  floss-red: "#c8323f"
  floss-blue: "#1f5fb0"
  floss-green: "#1e7f45"
  floss-violet: "#7a3e9d"
typography:
  brand:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.45
  caption:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.45
  numeral-tally:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
  numeral-chart:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "calc(var(--cell) * 0.85)"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  numeral-index:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
rounded:
  none: "0px"
  control: "2px"
  key: "3px"
spacing:
  hair: "1px"
  xs: "6px"
  sm: "8px"
  md: "14px"
  block: "18px"
  lg: "32px"
  xl: "40px"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-hover:
    backgroundColor: "{colors.tint}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.rule}"
  button-wide:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    width: "100%"
    height: "44px"
  button-on-band:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-on-band-hover:
    backgroundColor: "{colors.rule}"
  segment:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "8px 6px"
  segment-checked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  key-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  key-row-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  floss-swatch:
    backgroundColor: "{colors.floss-red}"
    textColor: "#ffffff"
    size: "28px"
  field-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "38px"
  header-band:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "0 32px"
    height: "64px"
  chart-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "18px"
  keycap:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.key}"
    padding: "0 0.35em"
---

# Design System: Minesaic

"Minesaic" is a working title and will change. This file records the system as shipped in the `clod/` prototype (tokens on `:root` in `clod/src/ui/styles.css`).

## Overview

**Creative North Star: "The Printed Cross-Stitch Chart"**

The board is a printed cross-stitch pattern laid on a table. A sheet of near-white chart paper carries a 50x50 grid with fine grey cell lines and charcoal heavy rules every ten cells; the clue runs sit in the chart's margins like a pattern's counting aids. Each mine color is a floss with its own printed symbol, and the floss key in the side panel is the palette, the legend and the stitch count at once. Everything around the chart is ink on paper: one charcoal header band, ruled tables, square-cornered controls with 1px ink borders.

The world is dense and quiet on purpose. Two thousand five hundred cells have to stay countable, so the chrome is neutral and nearly colorless, and the four saturated flosses carry almost all the color on screen. Type is Atkinson Hyperlegible throughout, with its Mono cut for every numeral, because the job is reading small numbers for a long time.

It refuses the grey bevelled Minesweeper tile and the pastel puzzle-app card grid. Finishing a chart lifts the grid, numbers and margins away and leaves only the stitched picture.

**Key Characteristics:**
- Chart paper on a pale grey table; one charcoal ink for band, text and heavy rules.
- Four saturated flosses, each locked to a symbol (circle, triangle, square, diamond).
- Heavy rules every 10 cells, carried into the clue margins, with index numbers at each rule.
- Selection is shown by inversion: ink fill, paper text.
- Square corners (2px at most on controls), 1px ink borders, ruled rather than boxed groupings.
- Monospaced tabular numerals for every count, clue and index.

## Colors

A neutral paper-and-ink set with four saturated flosses that mean something every time they appear.

### Primary
- **Charcoal Ink** (ink): text, the header band, borders of every control, the selected state of every choice, the focus outline. The one dark of the system.
- **Rule Charcoal** (rule): the heavy 10-cell rules, the chart frame and board border, the floss key's frame, and the hover state of ink-filled controls. A half-step lighter than ink so the rules read as printed lines, not as text.

### Secondary (the flosses)
- **Floss Red** (floss-red), paired with the circle.
- **Floss Blue** (floss-blue), paired with the triangle.
- **Floss Green** (floss-green), paired with the square.
- **Floss Violet** (floss-violet), paired with the diamond.

Flosses fill stitched cells (flat fill, white symbol at 70% of the cell), color the in-grid numbers and margin runs, and fill the key swatches. Floss Red doubles as the error and lost-state color; Floss Blue is the text-selection highlight. The hex values are duplicated in `clod/src/ui/palette.ts` and in the inline SVG symbol URIs; all three must change together.

### Neutral
- **Chart Paper** (paper): the chart sheet, revealed cells, control fills, and text on ink.
- **Table Grey** (table): the page ground the chart sits on.
- **Unworked Fabric** (fabric): hidden, unworked cells. Revealing a cell turns it from fabric to paper.
- **Hover Tint** (tint): hover on paper controls and the highlighted clue under the cursor.
- **Fine Line Grey** (line): single cell lines, row dividers in ruled tables, the block separators in the panel.
- **Pencil Grey** (muted): secondary text, hints, index numbers, hidden or empty runs.
- **Band Grey** (on-ink-muted): secondary text and outlines on the charcoal band and dock.

### Named Rules
**The Floss Is a Symbol Rule.** A floss color never travels alone. Wherever it marks meaning (stitched cell, key swatch, margin run, readout, dock button, roomy-cell number), its shape travels with it. Color is never the only signal. At 16px cells and up every revealed number prints its floss symbol beside it; at smaller sizes the cell readout names the hovered or cursor cell with its symbol and floss name, so a non-color signal exists at every cell size.

**The Flosses Are for the Chart Rule.** Floss color is spent on chart meaning, plus Floss Red for errors and loss. The chrome stays paper, table and ink; no floss is used as decoration.

## Typography

**Display / Body Font:** Atkinson Hyperlegible Next (with system-ui, sans-serif), self-hosted variable 200-800.
**Numeral Font:** Atkinson Hyperlegible Mono (with ui-monospace, monospace), self-hosted variable 200-800.

**Character:** a legibility face chosen for long reading of small text, set heavy (700-800) for labels and headings so the UI reads like printed chart captions. There is no separate display face; the brand mark is the same family at 800.

### Hierarchy
- **Brand** (800, 26px, tracking -0.02em; 22px under 900px): the name in the header band only.
- **Title** (800, 16px, line-height 1.25): panel section headings (Floss key, New puzzle, How to play).
- **Body** (400, 15px, line-height 1.45): the root size; field values.
- **Label** (700, 14px): segmented legends, field labels, button text, key rows (15px), zoom and checkbox labels. Hints (capped at 60ch) and the cell readout use 14px at 400 in Pencil Grey; the readout's cell position is bold ink.
- **Caption** (700, 12px): ruled-table column heads and the prototype tag.
- **Numerals** (Mono 700): tally values at 20px; clues and cell numbers at 0.85 of the cell size (clues drop to 0.72 below 900px; roomy-cell numbers drop to 0.75 to make room for the symbol); rule indexes at 11px in Pencil Grey; keycaps at 0.8em.

### Named Rules
**The Every Numeral Is Mono Rule.** Every number a player counts or compares (cell numbers, clue runs, stitches left, mistakes, zoom, seed, rule indexes) is set in Atkinson Hyperlegible Mono with tabular figures. Column heads over numbers may stay in the sans.

## Layout

A full-height column: a 64px charcoal header band, then a two-column work area (fluid chart stage and a fixed 360px panel, 40px gap, max width 1680px, padding 28px 40px 40px). The panel is sticky at 16px and scrolls on its own; its groups are separated by 1px Fine Line rules with 18px padding, not by cards.

The chart sits centered on the table, sized by the cell size (8-32px in 2px steps, about 13px at 1440x900). Column runs stack above the board and row runs sit to its left; both margins are sticky so clues stay in view when the board scrolls. At 16px cells and up the chart is "roomy" and prints each floss symbol, in its floss color, beside its colored number. The panel opens with Tool, then the cell readout, then the floss key, each its own ruled block.

Below 900px the work area becomes one column (16px gutters, 24px gap), the stage scrolls within 70vh with the clue margins sticky inside it, clues tighten (0.72 of the cell, 0.35em gaps between row runs) so more board shows beside them, the band wraps with the facts on their own line, the Tool and readout blocks leave the panel (the readout reappears directly under the board), and a fixed charcoal dock at the bottom carries the Reveal / Stitch tools and one 52px button per floss (44px tall touch targets, safe-area inset respected).

Spacing is a loose rhythm of 6, 8, 14, 18, 32 and 40px, with 1px gaps between cells.

## Elevation & Depth

Flat everywhere except one object: the chart sheet. It is a sheet of paper lying on the table, so it alone carries a soft, low shadow. Everything else is separated by 1px rules and by the paper / table / ink tonal steps.

### Shadow Vocabulary
- **Paper on Table** (`box-shadow: 0 1px 2px rgb(34 38 43 / 0.08), 0 10px 28px -14px rgb(34 38 43 / 0.3)`): the chart sheet only.
- **Paper Halo** (`box-shadow: 0 0 0 2px var(--paper)`): the swatch of the selected key row, separating it from the ink row fill. Structural, not depth.

### Named Rules
**The One Sheet Rule.** Only the chart casts a shadow. Panels, controls and status boxes are ruled, never lifted.

## Shapes

Square, printed geometry. Controls take a 2px corner at most (keycaps 3px); ruled tables, segmented strips, the chart sheet, cells and swatches are square. Borders are 1px ink on controls and 1px rule on the key and chart; the board takes a 2px rule border, matching the heavy rules. The four floss symbols are drawn on a 10x10 grid (circle, triangle, square, diamond) and are the only iconography; no icon set is used.

The keyboard cursor is a doubled outline (2px ink with 1px paper on both sides) a few pixels larger than the cell, so it reads on fabric, paper and every floss. A revealed mine is struck through with a two-tone diagonal over its symbol: ink edges around a paper core, so the strike reads on every floss.

## Components

### Buttons
Plain printed controls: paper fill, 1px ink border, bold label.
- **Shape:** near-square (2px), 36px tall, 14px side padding; wide submit buttons are 44px.
- **Default:** paper fill, ink text; hover to Hover Tint.
- **Primary:** ink fill, paper text; hover to Rule Charcoal. Used for Start and for confirming a destructive restart.
- **On band:** transparent with a paper border and paper text on the charcoal band; hover to Rule Charcoal. New puzzle stands alone at the band's far right.
- **Disabled:** 45% opacity, not-allowed cursor.
- **Focus:** 2px ink outline offset 2px everywhere; paper outline on the band and dock.

### Segmented Control
Radio choices drawn as one ruled strip: 1px ink frame, 1px ink dividers, no corners. The checked segment inverts to ink fill and paper text; unchecked segments hover to Hover Tint; a disabled segment drops to 40% opacity with a not-allowed cursor. A bold 14px legend sits above. Used for the Reveal / Stitch tool and puzzle settings.

### Floss Key (signature)
A ruled table that is the palette: a 1px rule frame on paper, a caption-size head row (symbol, floss, Left), and one row per floss with a 28px swatch (floss fill, white symbol), the floss name with its number keycap, and the stitches left in Mono. Rows hover to Hover Tint; the selected row inverts to ink, with a paper halo around its swatch and a darkened keycap.

### Inputs / Fields
- **Style:** 1px ink border, 2px corner, paper fill, 38px tall, 10px padding, regular weight; label above in bold 14px.
- **Select:** native arrow replaced by a drawn ink chevron.
- **Number:** spinners removed. The seed field is set in Mono.
- **File:** the selector button styled as a default button.
- **Focus:** the global 2px ink outline.

### Header Band
A 64px charcoal bar: brand at 800 with a small outlined "prototype" tag (1px Band Grey border, 2px corner, caption type), the puzzle facts as a definition list in Band Grey (the picture name in paper, bold), and the on-band New puzzle button.

### Status and Confirm Boxes
Paper boxes with a 1px ink border and 12-14px padding holding a bold sentence and actions. The lost state swaps the border to Floss Red.

### Keycaps
Mono 700 at 0.8em, paper fill, 1px Fine Line border thickened to 2px at the bottom, 3px corner. Used in the help list and on key rows.

### The Chart
The paper sheet (18px padding, 1px rule frame, Paper on Table shadow) holding sticky clue margins and the board. Cells are fabric when unworked, paper when revealed (number in its floss color), and floss-filled with a white symbol when stitched. Heavy rules every 10 cells run through the board and into both margins, with 11px Mono indexes (10, 20, 30, 40) in Pencil Grey at each rule, and small Pencil Grey center triangles on all four sides of the board pointing at the middle row and column. A cross-hair band (ink at 8%) tracks the hovered row and column, and the clue under it takes Hover Tint. Completed clues fade to 30%. Finishing hides margins, rules, indexes and center marks.

### Cell Readout
One line in words for the cell under the pointer or keyboard cursor: the position in bold ink ("Row 5, column 14"), then its state in Pencil Grey, with the floss named by its symbol and name in the floss color ("safe, 5 ◆ violet around"). On desktop it is its own ruled block in the panel between Tool and Floss key; below 900px it sits under the board. It is the non-color signal for numbers at every cell size and hides once the picture is finished.

### Motion
- **Mistake flash:** a dashed Floss Red frame with a 20% red wash, shown in two frames over 900ms with stepped timing and no easing, then hidden.
- **Finish:** switching to the picture is instant in CSS; a view transition glides the board over 800ms and cross-fades the rest over 450ms on `cubic-bezier(0.16, 1, 0.3, 1)`. Skipped when the player prefers reduced motion.

## Do's and Don'ts

### Do:
- **Do** pair every floss color with its symbol (circle red, triangle blue, square green, diamond violet) wherever it carries meaning.
- **Do** draw heavy rules every 10 cells in Rule Charcoal and carry them into the clue margins.
- **Do** show selection by inverting to ink fill and paper text (segments, key rows, primary actions; paper on ink in the dock).
- **Do** set every counted numeral in Atkinson Hyperlegible Mono with tabular figures.
- **Do** separate panel groups with 1px Fine Line rules, and keep controls at 1px ink borders with corners of 2px or less.
- **Do** keep the chart sheet the only shadowed object on the table.
- **Do** keep floss hex values in `styles.css`, `palette.ts` and the symbol URIs in sync.

### Don't:
- **Don't** use the grey bevelled Minesweeper tile or a pastel card grid for the board or its controls.
- **Don't** let color be the only signal for a floss, a state or an error.
- **Don't** spend floss color on chrome decoration; the band, panel and controls stay paper, table and ink.
- **Don't** wrap panel groups in shadowed or rounded cards.
- **Don't** ease the mistake flash; it is two frames and gone.
