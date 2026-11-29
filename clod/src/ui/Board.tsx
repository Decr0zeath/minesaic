import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { colCells, lineRuns, rowCells, type CellId, type Run } from '../engine/board';
import type { Action, GameState } from '../engine/game';
import { FlossSymbol } from './FlossSymbol';
import { flossById } from './palette';

export type Tool = 'reveal' | 'stitch';

interface BoardProps {
  game: GameState;
  cellSize: number;
  tool: Tool;
  floss: number;
  showSolution: boolean;
  /** After a win: true hides the grid and clues, leaving the stitched picture. */
  pictureView: boolean;
  onAction(action: Action): void;
  /** Tells the app which cell is under the pointer or keyboard cursor, for the panel's readout. */
  onPoint?(cell: CellId | null): void;
}

type DragAction = 'reveal' | 'paint' | 'erase';

export function Board({ game, cellSize, tool, floss, showSolution, pictureView, onAction, onPoint }: BoardProps) {
  const { puzzle } = game;
  const { width: w, height: h } = puzzle;
  const pitch = cellSize + 1;
  const cellsRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ action: DragAction; last: CellId } | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [cursor, setCursor] = useState<CellId>(() => Math.floor(h / 2) * w + Math.floor(w / 2));
  const [usingKeys, setUsingKeys] = useState(false);

  const act = (action: DragAction, cell: CellId) => {
    if (action === 'paint') onAction({ type: 'paint', cell, color: floss });
    else onAction({ type: action, cell });
  };

  const cellAt = (e: PointerEvent): CellId | null => {
    const rect = cellsRef.current!.getBoundingClientRect();
    const border = 2;
    const x = Math.floor((e.clientX - rect.left - border) / pitch);
    const y = Math.floor((e.clientY - rect.top - border) / pitch);
    return x >= 0 && y >= 0 && x < w && y < h ? y * w + x : null;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    const cell = cellAt(e);
    if (cell === null) return;
    // The right button always does the other tool.
    const useReveal = (tool === 'reveal') === (e.button === 0);
    let action: DragAction = useReveal ? 'reveal' : 'paint';
    if (action === 'paint' && game.rules.paint === 'free' && game.paint[cell] === floss) action = 'erase';
    act(action, cell);
    setCursor(cell);
    setUsingKeys(false);
    // Touch keeps native scrolling, so it acts on taps only.
    if (e.pointerType !== 'touch') {
      drag.current = { action, last: cell };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(e);
    setHover(cell === null ? null : { x: cell % w, y: Math.floor(cell / w) });
    const d = drag.current;
    if (!d || cell === null || cell === d.last) return;
    // Fill in the cells between pointer events so a fast drag leaves no gaps.
    for (const c of cellsBetween(d.last, cell, w)) act(d.action, c);
    d.last = cell;
    setCursor(cell);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 5 : 1;
    const x = cursor % w;
    const y = Math.floor(cursor / w);
    const move = (nx: number, ny: number) => {
      setCursor(Math.min(h - 1, Math.max(0, ny)) * w + Math.min(w - 1, Math.max(0, nx)));
      setUsingKeys(true);
    };
    const key = e.key.toLowerCase();
    if (key === 'arrowleft') move(x - step, y);
    else if (key === 'arrowright') move(x + step, y);
    else if (key === 'arrowup') move(x, y - step);
    else if (key === 'arrowdown') move(x, y + step);
    else if (key === ' ' || key === 'enter') act(tool === 'reveal' ? 'reveal' : 'paint', cursor);
    else if (key === 'x') act('reveal', cursor);
    else if (key === 'f' || key === 's') act('paint', cursor);
    else if (key === 'e') act('erase', cursor);
    else return;
    e.preventDefault();
    setUsingKeys(true);
  };

  const rowDone = useMemo(
    () => puzzle.rowClues.map((runs, y) => sameRuns(lineRuns(rowCells(w, y).map((c) => game.paint[c])), runs)),
    [game.paint, puzzle, w],
  );
  const colDone = useMemo(
    () => puzzle.colClues.map((runs, x) => sameRuns(lineRuns(colCells(w, h, x).map((c) => game.paint[c])), runs)),
    [game.paint, puzzle, w, h],
  );

  const cells = [];
  for (let i = 0; i < w * h; i++) {
    cells.push(<Cell key={i} cls={cellClass(game, i, showSolution)} text={cellText(game, i)} />);
  }

  const finished = game.status === 'won' && pictureView;
  // Roomy cells have space to print the floss symbol beside each number.
  const roomy = cellSize >= 16;
  const style = { '--cell': `${cellSize}px`, '--pitch': `${pitch}px`, '--w': w, '--h': h } as CSSProperties;
  const cx = cursor % w;
  const cy = Math.floor(cursor / w);
  const flash = game.lastMistake;
  const pointed = hover ? hover.y * w + hover.x : usingKeys ? cursor : null;
  useEffect(() => onPoint?.(pointed), [pointed, onPoint]);
  // Chart conventions: index numbers at every heavy rule, and marks at the middle row and column.
  const marks = (n: number) => Array.from({ length: Math.floor((n - 1) / 10) }, (_, k) => (k + 1) * 10);
  const middle = (n: number) => (n % 2 === 0 ? (n / 2) * pitch - 1 : Math.floor(n / 2) * pitch + cellSize / 2);

  return (
    <div className="board-wrap">
      <div className={`chart${finished ? ' is-finished' : ''}${roomy ? ' is-roomy' : ''}`} style={style}>
        <div className="corner" aria-hidden="true" />
        <div className="margin cols" aria-label="Column clues">
          {puzzle.colClues.map((runs, x) => (
            <Clue key={x} axis="col" runs={runs} visible={puzzle.colVisible[x]} done={colDone[x]} hot={hover?.x === x} />
          ))}
          <div className="heavy heavy-v" aria-hidden="true" />
          {marks(w).map((n) => (
            <span key={n} className="index index-col" style={{ left: 2 + n * pitch - 1 }} aria-hidden="true">
              {n}
            </span>
          ))}
          <svg className="center center-top" style={{ left: 2 + middle(w) - 4 }} width="8" height="5" viewBox="0 0 8 5" aria-hidden="true">
            <path d="M0 0h8L4 5z" />
          </svg>
        </div>
        <div className="margin rows" aria-label="Row clues">
          {puzzle.rowClues.map((runs, y) => (
            <Clue key={y} axis="row" runs={runs} visible={puzzle.rowVisible[y]} done={rowDone[y]} hot={hover?.y === y} />
          ))}
          <div className="heavy heavy-h" aria-hidden="true" />
          {marks(h).map((n) => (
            <span key={n} className="index index-row" style={{ top: 2 + n * pitch - 1 }} aria-hidden="true">
              {n}
            </span>
          ))}
          <svg className="center center-left" style={{ top: 2 + middle(h) - 4 }} width="5" height="8" viewBox="0 0 5 8" aria-hidden="true">
            <path d="M0 0v8l5-4z" />
          </svg>
        </div>
        <div
          ref={cellsRef}
          className="cells"
          role="application"
          aria-roledescription="board"
          aria-label={`Board, ${w} by ${h}. Arrow keys move, Space uses your tool, X reveals, F stitches.`}
          aria-describedby="cursor-status"
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => setHover(null)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={onKeyDown}
          onFocus={() => setUsingKeys(true)}
          onBlur={() => setUsingKeys(false)}
        >
          {cells}
          {hover && (
            <>
              <div className="cross cross-row" style={{ top: hover.y * pitch }} aria-hidden="true" />
              <div className="cross cross-col" style={{ left: hover.x * pitch }} aria-hidden="true" />
            </>
          )}
          <div className="heavy heavy-grid" aria-hidden="true" />
          <svg className="center" style={{ left: middle(w) - 4, top: h * pitch + 3 }} width="8" height="5" viewBox="0 0 8 5" aria-hidden="true">
            <path d="M0 5h8L4 0z" />
          </svg>
          <svg className="center" style={{ left: w * pitch + 3, top: middle(h) - 4 }} width="5" height="8" viewBox="0 0 5 8" aria-hidden="true">
            <path d="M5 0v8L0 4z" />
          </svg>
          {usingKeys && <div className="cursor" style={{ left: cx * pitch - 3, top: cy * pitch - 3 }} aria-hidden="true" />}
          {flash && (
            <div
              key={flash.n}
              className="flash"
              style={{ left: (flash.cell % w) * pitch - 3, top: Math.floor(flash.cell / w) * pitch - 3 }}
              aria-hidden="true"
            />
          )}
        </div>
        <p id="cursor-status" className="visually-hidden" aria-live="polite">
          {usingKeys ? describeCell(game, cursor) : ''}
        </p>
      </div>
      {!finished && <Readout game={game} cell={pointed} className="is-under" />}
    </div>
  );
}

/**
 * The cell under the pointer or cursor, in words, with its floss symbol. (Screen readers get #cursor-status.)
 * Desktop shows it in the panel; small screens show it under the board (see styles.css).
 */
export function Readout({ game, cell, className }: { game: GameState; cell: CellId | null; className?: string }) {
  const cls = className ? `readout ${className}` : 'readout';
  if (cell === null) {
    return (
      <p className={cls} aria-hidden="true">
        Point at a cell to read it here.
      </p>
    );
  }
  const { width, numberColor, numberValue } = game.puzzle;
  const where = `Row ${Math.floor(cell / width) + 1}, column ${(cell % width) + 1}`;
  const floss = (id: number) => {
    const f = flossById(id);
    return (
      <span className={`tone-${id}`}>
        <FlossSymbol shape={f.shape} size={11} /> {f.name.toLowerCase()}
      </span>
    );
  };
  let body;
  if (game.paint[cell]) body = <>stitched {floss(game.paint[cell])}{game.exploded[cell] ? ', a mine you revealed' : ''}</>;
  else if (game.revealed[cell]) {
    const color = numberColor[cell];
    body = color ? <>safe, {numberValue[cell]} {floss(color)} around</> : 'safe, no mines around';
  } else body = 'hidden';
  return (
    <p className={cls} aria-hidden="true">
      <strong>{where}</strong>: {body}
    </p>
  );
}

const Cell = memo(function Cell({ cls, text }: { cls: string; text: string }) {
  return <div className={cls}>{text}</div>;
});

const Clue = memo(function Clue({
  axis,
  runs,
  visible,
  done,
  hot,
}: {
  axis: 'row' | 'col';
  runs: Run[];
  visible: boolean;
  done: boolean;
  hot: boolean;
}) {
  // A hidden clue never dims: that would tell the player whether the line is already finished.
  const cls = `clue ${axis}${visible && done ? ' is-done' : ''}${hot ? ' is-hot' : ''}`;
  if (!visible) {
    return (
      <div className={cls} title="Hidden clue">
        <span className="run is-hidden">?</span>
      </div>
    );
  }
  return (
    <div className={cls}>
      {runs.length === 0 ? (
        <span className="run is-empty">0</span>
      ) : (
        runs.map((run, k) => (
          <span key={k} className={`run f${run.color}${run.length >= 10 ? ' is-wide' : ''}`}>
            <b>{run.length}</b>
            <FlossSymbol shape={flossById(run.color).shape} size="0.62em" />
          </span>
        ))
      )}
    </div>
  );
});

function cellClass(game: GameState, i: CellId, showSolution: boolean): string {
  const { paint, revealed, exploded, puzzle } = game;
  if (paint[i]) return `c p${paint[i]}${exploded[i] ? ' is-mine' : ''}`;
  if (revealed[i]) return puzzle.numberColor[i] ? `c r n${puzzle.numberColor[i]}` : 'c r';
  if (showSolution && puzzle.solution[i]) return `c g${puzzle.solution[i]}`;
  return 'c';
}

function cellText(game: GameState, i: CellId): string {
  return game.revealed[i] && game.puzzle.numberColor[i] ? String(game.puzzle.numberValue[i]) : '';
}

function describeCell(game: GameState, i: CellId): string {
  const { width } = game.puzzle;
  const where = `Row ${Math.floor(i / width) + 1}, column ${(i % width) + 1}`;
  if (game.paint[i]) {
    const name = flossById(game.paint[i]).name.toLowerCase();
    return `${where}: stitched ${name}${game.exploded[i] ? ', a mine you revealed' : ''}.`;
  }
  if (game.revealed[i]) {
    const color = game.puzzle.numberColor[i];
    if (!color) return `${where}: safe, no mines around.`;
    return `${where}: safe, ${game.puzzle.numberValue[i]} ${flossById(color).name.toLowerCase()} around.`;
  }
  return `${where}: hidden.`;
}

function sameRuns(a: Run[], b: Run[]): boolean {
  return a.length === b.length && a.every((r, k) => r.color === b[k].color && r.length === b[k].length);
}

/** Cells on a straight line from `from` (exclusive) to `to` (inclusive). */
function cellsBetween(from: CellId, to: CellId, width: number): CellId[] {
  const ax = from % width;
  const ay = Math.floor(from / width);
  const dx = (to % width) - ax;
  const dy = Math.floor(to / width) - ay;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const out: CellId[] = [];
  for (let t = 1; t <= steps; t++) out.push(Math.round(ay + (dy * t) / steps) * width + Math.round(ax + (dx * t) / steps));
  return out;
}
