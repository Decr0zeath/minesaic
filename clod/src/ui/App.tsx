import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Picture } from '../engine/board';
import { applyAction, newGame, remainingByColor, type Action, type GameState, type Rules } from '../engine/game';
import { randomPicture, samplePicture, SAMPLES, type SampleId } from '../engine/pictures';
import type { Difficulty, Puzzle } from '../engine/puzzle';
import { Board, Readout, type Tool } from './Board';
import { Segmented } from './controls';
import { FlossSymbol } from './FlossSymbol';
import { imageToPicture } from './image';
import { FLOSSES } from './palette';
import { Cancelled, useGenerator } from './useGenerator';

type PictureSource = SampleId | 'random' | 'image';

interface Settings {
  picture: PictureSource;
  size: number;
  colors: number;
  difficulty: Difficulty;
  mineReveal: Rules['mineReveal'];
  paint: Rules['paint'];
  seed: number;
}

const DEFAULT_CELL: Record<number, number> = { 15: 28, 25: 20, 50: 12 };
const MIN_CELL = 8;
const MAX_CELL = 32;
const NARROW = 900;
const newSeed = () => Math.floor(Math.random() * 90000) + 10000;

/**
 * The largest cell size (up to the default) that shows the whole chart in the window on
 * desktop. Clue sizes are estimates from the CSS in styles.css. Phones scroll the board instead.
 */
function fitCellSize(p: Puzzle): number {
  const preferred = DEFAULT_CELL[p.width] ?? 12;
  if (window.innerWidth < NARROW) return Math.max(preferred, 18);
  const colRuns = Math.max(1, ...p.colClues.map((r) => r.length));
  const rowRuns = Math.max(1, ...p.rowClues.map((r) => r.length));
  const availableHeight = window.innerHeight - 64 - 28 - 30 - 24;
  const availableWidth = window.innerWidth - 80 - 40 - 360 - 30 - 8;
  // Never below 12px: smaller cells make the numerals too small to read. The page scrolls instead.
  for (let c = preferred; c > 12; c--) {
    const font = c * 0.85;
    const clueHeight = colRuns * (font + font * 0.62 + 4) + 10;
    const clueWidth = rowRuns * (font * 0.6 * 2 + font * 0.62 + font * 0.6) + 12;
    if (p.height * (c + 1) + clueHeight <= availableHeight && p.width * (c + 1) + clueWidth <= availableWidth) return c;
  }
  return 12;
}

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

export function App() {
  const [settings, setSettings] = useState<Settings>(() => ({
    picture: 'lighthouse',
    size: 50,
    colors: 4,
    difficulty: 'normal',
    mineReveal: 'mistake',
    paint: 'checked',
    seed: newSeed(),
  }));
  const [file, setFile] = useState<File | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [tool, setTool] = useState<Tool>('reveal');
  const [floss, setFloss] = useState(1);
  const [cellSize, setCellSize] = useState(DEFAULT_CELL[50]);
  const [showSolution, setShowSolution] = useState(false);
  /** After a win: true hides the grid and clues so only the stitched picture shows. */
  const [pictureView, setPictureView] = useState(false);
  /** The game as it started; any action that changes something makes a new object. */
  const [startState, setStartState] = useState<GameState | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The cell under the pointer or keyboard cursor, read out in the panel. */
  const [pointed, setPointed] = useState<number | null>(null);
  const { generate, busy } = useGenerator();
  const latest = useRef(0);
  const formRef = useRef<HTMLElement>(null);

  const start = useCallback(
    async (s: Settings, image: File | null) => {
      const request = ++latest.current;
      setError(null);
      setConfirming(false);
      try {
        const picture: Picture =
          s.picture === 'random'
            ? randomPicture(s.size, s.size, s.colors, s.seed)
            : s.picture === 'image'
              ? await imageToPicture(image!, s.size, s.colors, s.seed)
              : samplePicture(s.picture, s.size, s.size, s.colors);
        const puzzle: Puzzle = await generate(picture, { seed: s.seed, difficulty: s.difficulty });
        if (request !== latest.current) return;
        const fresh = newGame(puzzle, { mineReveal: s.mineReveal, paint: s.paint });
        setGame(fresh);
        setStartState(fresh);
        setCellSize(fitCellSize(puzzle));
        setFloss(1);
        setShowSolution(false);
        setPictureView(false);
      } catch (e) {
        if (e instanceof Cancelled || request !== latest.current) return;
        setError(
          s.picture === 'image'
            ? 'Couldn’t read that image. Try a PNG or JPEG file.'
            : `Couldn’t make this puzzle: ${(e as Error).message}`,
        );
      }
    },
    [generate],
  );

  useEffect(() => {
    void start(settings, null);
    // Only the first puzzle starts on its own; later ones start from the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAction = useCallback((action: Action) => {
    setGame((g) => (g ? applyAction(g, action) : g));
  }, []);
  const dirty = game !== null && game !== startState;

  /**
   * The one authored moment: when the chart is finished, the clues and grid lift away and the
   * board settles into place as a picture. A view transition animates the change in layout.
   */
  const showPicture = useCallback((show: boolean) => {
    const apply = () => flushSync(() => setPictureView(show));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(apply);
    else apply();
  }, []);

  const won = game?.status === 'won';
  useEffect(() => {
    if (won) showPicture(true);
  }, [won, showPicture]);

  // Number keys pick a floss and T swaps the tool, wherever focus is (except in form fields).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (game && n >= 1 && n <= game.puzzle.colors) {
        setFloss(n);
        setTool('stitch');
      } else if (e.key.toLowerCase() === 't') {
        setTool((t) => (t === 'reveal' ? 'stitch' : 'reveal'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game]);

  const remaining = useMemo(() => (game ? remainingByColor(game) : []), [game]);
  const mines = useMemo(() => game?.puzzle.solution.reduce((n, v) => n + (v ? 1 : 0), 0) ?? 0, [game?.puzzle]);
  const stitched = mines - remaining.slice(1).reduce((a, b) => a + b, 0);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const canStart = settings.picture !== 'image' || file !== null;
  const requestStart = () => {
    if (!canStart) return;
    if (dirty && game?.status === 'playing' && !confirming) setConfirming(true);
    else void start(settings, file);
  };
  const openForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.current?.querySelector<HTMLElement>('select')?.focus({ preventScroll: true });
  };

  const puzzle = game?.puzzle;
  const flosses = FLOSSES.slice(0, puzzle?.colors ?? 0);

  return (
    <div className="app">
      <header className="band">
        <div className="brand">
          Minesaic <span className="tag">prototype</span>
        </div>
        {puzzle && (
          <dl className="facts">
            {[
              ['Picture', puzzle.name],
              ['Size', `${puzzle.width} × ${puzzle.height}`],
              ['Flosses', puzzle.colors === 1 ? '1 floss' : `${puzzle.colors} flosses`],
              ['Level', DIFFICULTY_LABEL[puzzle.difficulty]],
              ['Seed', `Seed ${puzzle.seed}`],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="visually-hidden">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <button type="button" className="button on-band" onClick={openForm}>
          New puzzle
        </button>
      </header>

      <main className="work">
        <section className="stage" aria-label="Chart" aria-busy={busy}>
          {game ? (
            <div className={busy ? 'stage-inner is-waiting' : 'stage-inner'}>
              <Board
                game={game}
                cellSize={cellSize}
                tool={tool}
                floss={floss}
                showSolution={showSolution || game.status === 'lost'}
                pictureView={pictureView}
                onAction={onAction}
                onPoint={setPointed}
              />
            </div>
          ) : (
            <p className="stage-note">{error ?? 'Drawing the chart…'}</p>
          )}
        </section>

        <aside className="panel">
          <section className="block tool-block">
            <Segmented<Tool>
              legend="Tool"
              options={[
                { value: 'reveal', label: 'Reveal' },
                { value: 'stitch', label: 'Stitch' },
              ]}
              value={tool}
              onChange={setTool}
            />
            <p className="hint">Right-click does the other one. Drag to work along a line.</p>
          </section>

          {game && game.status !== 'won' && (
            <section className="block readout-block" aria-label="Cell under the pointer">
              <Readout game={game} cell={pointed} />
            </section>
          )}

          {puzzle && (
            <section className="block">
              <h2 id="key-heading">Floss key</h2>
              <div className="key" role="radiogroup" aria-labelledby="key-heading">
                <div className="key-head" aria-hidden="true">
                  <span>Symbol</span>
                  <span>Floss</span>
                  <span className="num">Left</span>
                </div>
                {flosses.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={floss === f.id}
                    className={`key-row${floss === f.id ? ' is-selected' : ''}`}
                    onClick={() => {
                      setFloss(f.id);
                      setTool('stitch');
                    }}
                  >
                    <span className={`swatch f${f.id}`}>
                      <FlossSymbol shape={f.shape} size={14} />
                    </span>
                    <span>
                      {f.name} <kbd>{f.id}</kbd>
                    </span>
                    <span className="num">{remaining[f.id] < 0 ? `${-remaining[f.id]} extra` : remaining[f.id]}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {game && (
            <section className="block">
              <dl className="tally">
                <div>
                  <dt>Stitched</dt>
                  <dd>
                    {stitched} <span>of {mines}</span>
                  </dd>
                </div>
                <div>
                  <dt>Mistakes</dt>
                  <dd>{game.mistakes}</dd>
                </div>
              </dl>
              {game.status === 'playing' && game.rules.paint === 'free' && remaining.slice(1).every((n) => n <= 0) && (
                <p className="status" role="status">
                  Every floss is used up, but some stitches are in the wrong place. Find them and erase them.
                </p>
              )}
              {game.status === 'won' && (
                <div className="status is-won" role="status">
                  <p>
                    Chart finished: {game.puzzle.name}, {game.mistakes === 1 ? '1 mistake' : `${game.mistakes} mistakes`}.
                  </p>
                  <button type="button" className="button" onClick={() => showPicture(!pictureView)}>
                    {pictureView ? 'Show the clues' : 'Show the picture'}
                  </button>
                </div>
              )}
              {game.status === 'lost' && (
                <div className="status is-lost" role="status">
                  <p>You revealed a mine, so this board is over. The faint stitches show the answer.</p>
                  <button type="button" className="button" onClick={openForm}>
                    Choose a new puzzle
                  </button>
                </div>
              )}
              <p className="hint">
                {game.rules.mineReveal === 'mistake' ? 'A revealed mine counts a mistake.' : 'A revealed mine ends the game.'}{' '}
                {game.rules.paint === 'checked'
                  ? 'Stitches are checked as you go.'
                  : 'Stitches aren’t checked until the chart is right.'}
              </p>
              <div className="zoom">
                <span id="zoom-label">Cell size</span>
                <div className="zoom-buttons" role="group" aria-labelledby="zoom-label">
                  <button type="button" className="button" aria-label="Smaller cells" disabled={cellSize <= MIN_CELL} onClick={() => setCellSize((c) => c - 2)}>
                    −
                  </button>
                  <output>{cellSize} px</output>
                  <button type="button" className="button" aria-label="Larger cells" disabled={cellSize >= MAX_CELL} onClick={() => setCellSize((c) => c + 2)}>
                    +
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="block" ref={formRef} aria-labelledby="form-heading">
            <h2 id="form-heading">New puzzle</h2>
            <label className="field">
              <span>Picture</span>
              <select value={settings.picture} onChange={(e) => update({ picture: e.target.value as PictureSource })}>
                {SAMPLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (sample)
                  </option>
                ))}
                <option value="random">Random blobs</option>
                <option value="image">Your image…</option>
              </select>
            </label>
            {settings.picture === 'image' && (
              <label className="field">
                <span>Image file</span>
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            <Segmented
              legend="Size"
              options={[15, 25, 50].map((n) => ({ value: n, label: `${n} × ${n}` }))}
              value={settings.size}
              onChange={(size) => update({ size })}
            />
            <Segmented
              legend="Flosses"
              options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
              value={settings.colors}
              onChange={(colors) => update({ colors })}
            />
            <Segmented
              legend="Level"
              options={(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))}
              value={settings.difficulty}
              onChange={(difficulty) => update({ difficulty })}
            />
            <Segmented
              legend="Revealing a mine"
              options={[
                { value: 'mistake', label: 'Counts a mistake' },
                { value: 'lose', label: 'Ends the game' },
              ]}
              value={settings.mineReveal}
              onChange={(mineReveal) => update({ mineReveal })}
            />
            <Segmented
              legend="Stitches"
              options={[
                { value: 'checked', label: 'Checked as you go' },
                { value: 'free', label: 'Free until the end' },
              ]}
              value={settings.paint}
              onChange={(paint) => update({ paint })}
            />
            <div className="field seed">
              <label htmlFor="seed">Seed</label>
              <div className="seed-row">
                <input
                  id="seed"
                  type="number"
                  inputMode="numeric"
                  value={settings.seed}
                  onChange={(e) => update({ seed: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                />
                <button type="button" className="button" onClick={() => update({ seed: newSeed() })}>
                  Shuffle
                </button>
              </div>
            </div>
            {confirming ? (
              <div className="confirm" role="alert">
                <p>This throws away the board you’re working on.</p>
                <div className="confirm-actions">
                  <button type="button" className="button is-primary" onClick={() => void start(settings, file)}>
                    Discard and start
                  </button>
                  <button type="button" className="button" onClick={() => setConfirming(false)}>
                    Keep playing
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="button is-primary is-wide" disabled={!canStart || busy} onClick={requestStart}>
                {busy ? 'Drawing the chart…' : 'Start puzzle'}
              </button>
            )}
            {!canStart && <p className="hint">Choose an image file first.</p>}
            {error && game && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </section>

          <section className="block" aria-labelledby="help-heading">
            <h2 id="help-heading">How to play</h2>
            <p className="hint">
              Each colored number counts the mines of its color in the 8 cells around it. The margins list each row’s
              and column’s runs of mines in order. Same-colored runs have a gap between them; different colors can
              touch.
            </p>
            <ul className="keys">
              <li>
                <kbd>←</kbd>
                <kbd>↑</kbd>
                <kbd>→</kbd>
                <kbd>↓</kbd> move <kbd>Shift</kbd> jumps 5
              </li>
              <li>
                <kbd>Space</kbd> use your tool, <kbd>X</kbd> reveal, <kbd>F</kbd> stitch
                {settings.paint === 'free' || game?.rules.paint === 'free' ? (
                  <>
                    , <kbd>E</kbd> erase
                  </>
                ) : null}
              </li>
              <li>
                <kbd>1</kbd>–<kbd>{puzzle?.colors ?? 4}</kbd> pick a floss, <kbd>T</kbd> swap tools
              </li>
            </ul>
          </section>

          {import.meta.env.DEV && puzzle && (
            <section className="block dev" aria-labelledby="dev-heading">
              <h2 id="dev-heading">Prototype tools</h2>
              <label className="check">
                <input type="checkbox" checked={showSolution} onChange={(e) => setShowSolution(e.target.checked)} />
                <span>Show the answer as faint stitches</span>
              </label>
              <button
                type="button"
                className="button dev-solve"
                disabled={game?.status !== 'playing'}
                onClick={() =>
                  game?.puzzle.solution.forEach((color, cell) => {
                    if (game.paint[cell] === color) return;
                    onAction(color ? { type: 'paint', cell, color } : { type: 'erase', cell });
                  })
                }
              >
                Stitch the answer
              </button>
              <p className="hint">
                Generated in {puzzle.stats.ms} ms. To make it solvable without guessing, the generator showed{' '}
                {puzzle.stats.lineHints} more line clues and revealed {puzzle.stats.cellHints} cells, in{' '}
                {puzzle.stats.passes} passes. {puzzle.rowVisible.filter((v) => !v).length +
                  puzzle.colVisible.filter((v) => !v).length}{' '}
                clues stay hidden.
              </p>
            </section>
          )}
        </aside>
      </main>

      {puzzle && (
        <nav className="dock" aria-label="Tool and floss">
          <button type="button" className={`dock-tool${tool === 'reveal' ? ' is-selected' : ''}`} aria-pressed={tool === 'reveal'} onClick={() => setTool('reveal')}>
            Reveal
          </button>
          {flosses.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`dock-floss f${f.id}${tool === 'stitch' && floss === f.id ? ' is-selected' : ''}`}
              aria-pressed={tool === 'stitch' && floss === f.id}
              aria-label={`Stitch ${f.name}`}
              onClick={() => {
                setFloss(f.id);
                setTool('stitch');
              }}
            >
              <FlossSymbol shape={f.shape} size={16} />
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
