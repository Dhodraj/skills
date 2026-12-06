import {Audio, Circle, Line, Node, Rect, Txt, makeScene2D} from '@revideo/2d';
import {all, chain, createRef, easeInCubic, easeInOutCubic, easeOutBack, easeOutCubic, map, tween, useThread, waitFor} from '@revideo/core';
import captions from '../captions.json';
import {ACCENT, BG, EMPTY, GREY, HIT, LINE, MONO, SANS, TEXT, WRITE, loadFonts, makeCaption} from '../theme';

const RED = '#E5604D';
const WORDS = ['You', 'are', 'a', 'helpful', 'bot.', 'Read', 'the', 'contract', 'below', 'It', 'says', 'the', 'fee', 'is', 'paid', 'monthly'];
const CHANGED = 3, SWAP = 'polite';
const COLS = 16, ROWS = 6, PITCH = 96, X0 = -720, ROWP = 40, GRID_Y = -90, WORD_Y = -150;
const colX = (c: number) => X0 + c * PITCH;
const FS = 30, CW = FS * 0.6, SENT = WORDS.join(' ').length;
const sentX = WORDS.map((w, i) => -SENT * CW / 2 + ((i ? WORDS.slice(0, i).join(' ').length + 1 : 0) + w.length / 2) * CW);
const rnd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;

// Captions are the exact text spoken by `say -v Samantha` in public/caching-beat-N.wav.
const CAPTIONS: string[] = captions;
const PAD = 1.3;

function* until(t: number) {
  const now = useThread().time();
  if (t > now) yield* waitFor(t - now);
}

// One counter, used for the stake (beat 1) and the payoff (beat 9).
function makeCounter(view: Node) {
  const root = createRef<Node>(), txt = createRef<Txt>(), label = createRef<Txt>(), fill = createRef<Rect>();
  view.add(
    <Node ref={root} y={-60}>
      <Txt ref={label} text={''} fontFamily={MONO} fontSize={30} fill={GREY} y={-190} />
      <Txt ref={txt} text={'0.0'} fontFamily={SANS} fontWeight={700} fontSize={240} fill={TEXT} />
      <Rect width={900} height={14} radius={7} fill={EMPTY} y={190} />
      <Rect ref={fill} width={0} height={14} radius={7} fill={ACCENT} y={190} offset={[-1, 0]} x={-450} />
    </Node>,
  );
  function* race(to: number, max: number, fmt: (v: number) => string, labelText: string, dur: number, color: string) {
    label().text(labelText);
    fill().fill(color);
    yield* tween(dur, t => {
      const e = 1 - Math.pow(1 - t, 4);
      txt().text(fmt(to * e));
      fill().width(900 * (to / max) * e);
      txt().scale(1 + 0.04 * Math.sin(t * 60) * (1 - t));
    });
    txt().text(fmt(to));
    txt().scale(1);
  }
  return {root, txt, label, fill, race};
}

export default makeScene2D('caching', function* (view) {
  view.fill(BG);
  yield* loadFonts();
  const caption = makeCaption(view);

  const clips = CAPTIONS.map(() => createRef<Audio>());
  clips.forEach((c, i) => view.add(<Audio ref={c} src={`/caching-beat-${i + 1}.wav`} play={false} />));
  yield* waitFor(0.3);
  const L = clips.map(c => c().getDuration() + PAD);
  const B = L.reduce((acc, l) => [...acc, acc[acc.length - 1] + l], [useThread().time()]);

  function* startBeat(i: number) {
    clips[i]().play();
    caption().text(CAPTIONS[i]);
    yield* caption().opacity(1, 0.25);
  }
  function* endBeat(i: number) {
    yield* until(B[i + 1] - 0.2);
    yield* caption().opacity(0, 0.2);
  }

  // Beat 1: the counter races to 12.6 B
  const counter = makeCounter(view);
  yield* startBeat(0);
  yield* counter.race(12.6, 12.6, v => `${v.toFixed(1)} B`, 'tokens read, last 7 days', L[0] - 0.9, ACCENT);
  yield* endBeat(0);

  // Beat 2: "15x" slams in, "?" pulses
  yield* startBeat(1);
  const big = createRef<Txt>(), q = createRef<Txt>(), ring = createRef<Circle>();
  view.add(<Circle ref={ring} size={200} stroke={WRITE} lineWidth={14} opacity={0} x={-100} y={-40} />);
  view.add(<Txt ref={big} text={'15x'} fontFamily={SANS} fontWeight={700} fontSize={420} fill={HIT} x={-120} y={-40} opacity={0} scale={4} />);
  view.add(<Txt ref={q} text={'?'} fontFamily={SANS} fontWeight={700} fontSize={320} fill={WRITE} x={430} y={-40} opacity={0} />);
  yield* all(
    counter.root().y(-400, 0.5, easeInOutCubic), counter.root().scale(0.3, 0.5, easeInOutCubic), counter.root().opacity(0.55, 0.5),
  );
  yield* all(big().opacity(1, 0.08), big().scale(1, 0.4, easeOutBack));
  yield* all(
    ring().opacity(0.9, 0.05).to(0, 0.5), ring().size(1600, 0.5, easeOutCubic),
    chain(big().x(-120 + 16, 0.04), big().x(-120 - 16, 0.06), big().x(-120 + 8, 0.06), big().x(-120, 0.06)),
  );
  yield* q().opacity(1, 0.2);
  for (let i = 0; i < 3; i++) yield* chain(q().scale(1.3, 0.3), q().scale(1, 0.3));
  yield* endBeat(1);

  // Beat 3: the prompt text glows, a tentative tick
  yield* startBeat(2);
  yield* all(big().opacity(0, 0.3), q().opacity(0, 0.3), counter.root().opacity(0, 0.3));
  const wordTxt = WORDS.map((w, i) => new Txt({text: w, fontFamily: MONO, fontSize: FS, fill: TEXT, x: sentX[i], y: -60, opacity: 0}));
  wordTxt.forEach(w => view.add(w));
  yield* all(...wordTxt.map((w, i) => chain(waitFor(i * 0.02), w.opacity(1, 0.2))));
  yield* all(...wordTxt.map(w => all(w.fill(ACCENT, 0.4), w.shadowColor(ACCENT, 0.4), w.shadowBlur(26, 0.4))));
  const tick = createRef<Line>();
  view.add(<Line ref={tick} points={[[-26, 4], [-8, 24], [30, -22]]} stroke={GREY} lineWidth={12} lineCap={'round'} x={0} y={110} end={0} opacity={0.7} />);
  yield* tick().end(0.55, 0.5);
  yield* waitFor(0.15);
  yield* tick().end(1, 0.35);
  yield* endBeat(2);

  // Beat 4: the text shatters into the token x layer grid
  yield* startBeat(3);
  yield* tick().opacity(0, 0.15);
  const root = new Node({});
  view.add(root);
  const cells: Rect[][] = [];
  for (let r = 0; r < ROWS; r++) {
    cells.push([]);
    root.add(<Txt text={`L${r + 1}`} fontFamily={MONO} fontSize={18} fill={GREY} x={-850} y={GRID_Y + r * ROWP} />);
    for (let c = 0; c < COLS; c++) {
      const cell = new Rect({x: colX(c), y: GRID_Y + r * ROWP, width: 88, height: 34, radius: 4, fill: EMPTY, stroke: LINE, lineWidth: 1, opacity: 0});
      cell.add(<Txt text={'K,V'} fontFamily={MONO} fontSize={15} fill={BG} opacity={0} />);
      root.add(cell);
      cells[r].push(cell);
    }
  }
  const paint = (cell: Rect, color: string, d = 0.2) => all(cell.fill(color, d), cell.stroke(color, d), cell.children()[0].opacity(0.85, d));
  yield* all(...cells.flat().map(c => c.opacity(1, 0.2)), ...wordTxt.map(w => all(w.shadowBlur(0, 0.2), w.fill(TEXT, 0.2))));
  // burst apart
  yield* all(...wordTxt.map((w, i) => all(
    w.x(sentX[i] + rnd(i, 1) * 360, 0.25, easeOutCubic), w.y(-60 + rnd(i, 2) * 300, 0.25, easeOutCubic), w.rotation(rnd(i, 3) * 120, 0.25, easeOutCubic),
  )));
  // fly to columns
  yield* all(...wordTxt.map((w, i) => chain(waitFor(i * 0.02), all(
    w.x(colX(i), 0.5, easeInOutCubic), w.y(WORD_Y, 0.5, easeInOutCubic), w.rotation(0, 0.5, easeInOutCubic), w.fontSize(18, 0.5),
  ))));
  // cells fill, column by column
  yield* all(...Array.from({length: COLS}, (_, c) => chain(waitFor(c * 0.04), all(...cells.map((row, r) => chain(waitFor(r * 0.025), paint(row[c], ACCENT)))))));
  yield* endBeat(3);

  // Beats 5-7: loop 3, a question as a situation (two prompts, one word changed at the top)
  const CFS = 30, CCW = CFS * 0.6, ROWS_IDX = [[0, 5], [5, 9], [9, 16]];
  const RIGHT = WORDS.map((w, i) => (i === CHANGED ? SWAP : w));
  function makeCard(cx: number, label: string, words: string[]) {
    const g = new Node({x: cx, y: -40, opacity: 0});
    g.add(<Rect width={830} height={380} radius={18} fill={EMPTY} stroke={LINE} lineWidth={3} />);
    g.add(<Txt text={label} fontFamily={MONO} fontSize={26} fill={GREY} y={-150} />);
    const chips: Rect[] = [];
    ROWS_IDX.forEach(([a, b], r) => {
      const w = words.slice(a, b).map(t => t.length * CCW + 24);
      let x = -(w.reduce((s, v) => s + v, 0) + 10 * (w.length - 1)) / 2;
      w.forEach((cw, k) => {
        const chip = new Rect({x: x + cw / 2, y: -30 + r * 90, width: cw, height: 52, radius: 8, fill: BG, stroke: LINE, lineWidth: 2});
        chip.add(<Txt text={words[a + k]} fontFamily={MONO} fontSize={CFS} fill={TEXT} />);
        g.add(chip);
        chips.push(chip);
        x += cw + 10;
      });
    });
    view.add(g);
    return {g, chips};
  }
  const cardL = makeCard(-430, 'before', WORDS), cardR = makeCard(430, 'after', RIGHT);
  const chipTxt = (c: Rect) => c.children()[0] as Txt;
  const mark = (c: Rect, col: string, d = 0.3) => all(c.stroke(col, d), chipTxt(c).fill(col, d), chipTxt(c).shadowColor(col, d), chipTxt(c).shadowBlur(col === LINE ? 0 : 22, d));
  const amber = (c: Rect, d = 0.15) => all(c.fill(WRITE, d), c.stroke(WRITE, d), chipTxt(c).fill(BG, d), chipTxt(c).shadowBlur(0, d));
  const teal = (c: Rect, d = 0.2) => all(c.fill(ACCENT, d), c.stroke(ACCENT, d), chipTxt(c).fill(BG, d), chipTxt(c).shadowBlur(0, d));

  // Beat 5: the two prompts, "helpful" -> "polite" at the top, a "?"
  yield* startBeat(4);
  yield* all(...[...root.children(), ...wordTxt].map(n => (n as Node).opacity(0, 0.35)), cardL.g.opacity(1, 0.4), cardR.g.opacity(1, 0.4));
  const swapNote = createRef<Txt>(), q3 = createRef<Txt>();
  view.add(<Txt ref={swapNote} text={'"helpful" -> "polite"'} fontFamily={MONO} fontWeight={700} fontSize={40} fill={WRITE} x={-130} y={-330} opacity={0} />);
  view.add(<Txt ref={q3} text={'?'} fontFamily={SANS} fontWeight={700} fontSize={130} fill={WRITE} x={330} y={-330} opacity={0} />);
  yield* all(mark(cardL.chips[CHANGED], WRITE), mark(cardR.chips[CHANGED], WRITE), swapNote().opacity(1, 0.3));
  yield* q3().opacity(1, 0.2);
  for (let i = 0; i < 2; i++) yield* chain(q3().scale(1.3, 0.3), q3().scale(1, 0.3));
  yield* endBeat(4);

  // Beat 6: the guess. The contract glows green; a tentative tick
  yield* startBeat(5);
  yield* all(swapNote().opacity(0, 0.2), q3().opacity(0, 0.2));
  const contract = [...cardL.chips, ...cardR.chips].filter(c => !(c === cardL.chips[CHANGED] || c === cardR.chips[CHANGED])).filter(c => cardL.chips.indexOf(c) >= 5 || cardR.chips.indexOf(c) >= 5);
  yield* all(...contract.map(c => mark(c, HIT, 0.4)));
  const tickA = createRef<Line>(), tickB = createRef<Line>();
  view.add(<Line ref={tickA} points={[[-26, 4], [-8, 24]]} stroke={GREY} lineWidth={12} lineCap={'round'} y={250} end={0} opacity={0.7} />);
  view.add(<Line ref={tickB} points={[[-8, 24], [30, -22]]} stroke={GREY} lineWidth={12} lineCap={'round'} y={250} end={0} opacity={0.7} />);
  yield* tickA().end(1, 0.25);
  yield* tickB().end(0.55, 0.3);
  yield* waitFor(0.1);
  yield* tickB().end(1, 0.3);
  yield* endBeat(5);

  // Beat 7a: the reveal starts. The tick breaks
  yield* startBeat(6);
  yield* all(tickA().stroke(RED, 0.1), tickB().stroke(RED, 0.1), tickA().opacity(1, 0.1), tickB().opacity(1, 0.1));
  yield* chain(tickB().x(14, 0.05), tickB().x(-14, 0.07), tickB().x(8, 0.07), tickB().x(0, 0.05));
  yield* all(
    tickA().y(250 + 90, 0.5, easeInCubic), tickA().rotation(-50, 0.5), tickA().opacity(0, 0.5),
    tickB().y(250 + 60, 0.5, easeInCubic), tickB().rotation(30, 0.5), tickB().opacity(0, 0.5),
    ...cardR.chips.slice(5).map(c => mark(c, LINE, 0.5)),
  );
  yield* endBeat(6);

  // Beat 7b: amber dominoes from "polite" to the end
  yield* startBeat(7);
  const legend = createRef<Txt>(), legend2 = createRef<Txt>();
  view.add(<Txt ref={legend} text={'reused'} fontFamily={MONO} fontSize={28} fill={ACCENT} x={-120} y={250} opacity={0} />);
  view.add(<Txt ref={legend2} text={'recomputed'} fontFamily={MONO} fontSize={28} fill={WRITE} x={120} y={250} opacity={0} />);
  yield* all(
    legend().opacity(1, 0.2), legend2().opacity(1, 0.2),
    ...cardL.chips.map(c => teal(c)), ...cardR.chips.slice(0, CHANGED).map(c => teal(c)),
    mark(cardR.chips[CHANGED], LINE, 0.1),
  );
  yield* waitFor(0.25);
  yield* all(...cardR.chips.slice(CHANGED).map((c, k) => chain(waitFor(k * 0.14), all(amber(c), chain(c.scale(1.2, 0.08), c.scale(1, 0.12))))));
  yield* endBeat(7);

  // Beat 8: red flash on line 1 of a system prompt
  yield* startBeat(8);
  const ROWH = 62, ROWY = (i: number) => -100 + i * ROWH;
  const LINES = ['Current time: 2026-12-05 09:14:03', 'You are a coding assistant.', 'Tools: read, edit, run', 'Project rules: 140 lines', 'Style guide: 80 lines'];
  const card = createRef<Rect>(), title = createRef<Txt>(), rowBg = createRef<Rect>(), tint = createRef<Rect>();
  const rows = LINES.map(() => createRef<Txt>());
  view.add(
    <Rect ref={card} y={-40} width={1100} height={430} radius={18} fill={EMPTY} stroke={LINE} lineWidth={3} opacity={0}>
      <Txt ref={title} text={'system prompt'} fontFamily={MONO} fontSize={26} fill={GREY} y={-175} />
      <Rect ref={rowBg} x={0} y={ROWY(0)} width={1040} height={54} radius={8} fill={RED} opacity={0} />
      {LINES.map((l, i) => <Txt ref={rows[i]} text={l} fontFamily={MONO} fontSize={32} fill={TEXT} offset={[-1, 0]} x={-480} y={ROWY(i)} />)}
    </Rect>,
  );
  view.add(<Rect ref={tint} width={1920} height={1080} fill={RED} opacity={0} />);
  tint().moveToBottom();
  yield* all(
    ...[cardL.g, cardR.g, legend(), legend2(), tickA(), tickB()].map(n => (n as Node).opacity(0, 0.35)),
    card().opacity(1, 0.4),
  );
  for (let i = 0; i < 3; i++) yield* all(rowBg().opacity(0.8, 0.08), tint().opacity(0.22, 0.08), card().stroke(RED, 0.08), rows[0]().fill(TEXT, 0.08), chain(waitFor(0.1), all(rowBg().opacity(0.25, 0.12), tint().opacity(0, 0.12))));
  yield* all(rowBg().opacity(0.6, 0.15), rows[0]().fill(RED, 0.15), ...rows.slice(1).map(r => r().fill(WRITE, 0.3)));
  yield* endBeat(8);

  // Beat 9a: the timestamp changes every request
  yield* startBeat(9);
  for (let k = 1; k <= 3; k++) {
    yield* waitFor(0.5);
    rows[0]().text(`Current time: 2026-12-05 09:14:0${3 + k}`);
    yield* all(chain(rowBg().opacity(1, 0.08), rowBg().opacity(0.6, 0.2)));
  }
  yield* endBeat(9);

  // Beat 9b: the card flips from cause to fix; the timestamp slides to the bottom
  yield* startBeat(10);
  yield* all(card().scale.x(0, 0.3, easeInCubic), card().scale.y(1.06, 0.3, easeInCubic));
  title().text('the fix');
  title().fill(HIT);
  card().stroke(HIT);
  rowBg().opacity(0);
  rows[0]().fill(WRITE);
  rows.slice(1).forEach(r => r().fill(HIT));
  yield* all(card().scale.x(1, 0.4, easeOutBack), card().scale.y(1, 0.4, easeOutCubic));
  yield* waitFor(0.15);
  yield* all(
    rows[0]().y(ROWY(4), 0.7, easeInOutCubic),
    ...rows.slice(1).map((r, i) => r().y(ROWY(i), 0.7, easeInOutCubic)),
  );
  yield* endBeat(10);

  // Beat 10: the same counter freezes on 98.6%
  yield* startBeat(11);
  yield* card().opacity(0, 0.35);
  counter.root().scale(1);
  counter.txt().fill(TEXT);
  counter.label().text('');
  yield* all(counter.root().y(-60, 0.4, easeInOutCubic), counter.root().opacity(1, 0.4));
  yield* counter.race(98.6, 100, v => `${v.toFixed(1)}%`, 'of your input came from the cache', 1.9, HIT);
  yield* all(counter.txt().fill(HIT, 0.15), counter.txt().shadowColor(HIT, 0.15), counter.txt().shadowBlur(60, 0.3), chain(counter.root().scale(1.12, 0.12), counter.root().scale(1, 0.25, easeOutBack)));
  yield* endBeat(11);
  yield* waitFor(0.3);
});
