import {Rect, Txt, makeScene2D} from '@revideo/2d';
import {all, chain, easeInOutCubic, useThread, waitFor} from '@revideo/core';
import {ACCENT, BG, GREY, HIT, MONO, SANS, TEXT, WRITE, loadFonts} from '../theme';

const CARDS = [
  {cause: 'Timestamp at the top', causeBody: 'It changes every request, so the prefix never matches. No hit.', fix: 'Move it to the end', fixBody: 'Stable text first. The timestamp joins the changing part, last.'},
  {cause: 'Tool definition edited', causeBody: 'Tools come first. Change one and every block after it is new.', fix: 'Freeze the tools', fixBody: 'Edit them rarely. Expect one full-price request after each edit.'},
  {cause: 'Gap longer than the TTL', causeBody: 'The entry expires after 5 minutes unused. The next request pays the write again.', fix: 'Keep it warm', fixBody: 'Send within 5 minutes, or ask for the 1-hour TTL.'},
  {cause: 'Two first requests at once', causeBody: 'The entry exists only after the first response starts. Both pay full price.', fix: 'Send one first', fixBody: 'Wait for its first response, then send the rest.'},
];
const PITCH = 470, W = 430, H = 540;

function* until(t: number) {
  const now = useThread().time();
  if (t > now) yield* waitFor(t - now);
}

export default makeScene2D('breaks', function* (view) {
  view.fill(BG);
  yield* loadFonts();
  yield* waitFor(0.2);

  const title = new Txt({text: 'Where it breaks', fontFamily: SANS, fontWeight: 700, fontSize: 84, fill: TEXT, y: -400, opacity: 0});
  view.add(title);

  const faces = CARDS.map((c, i) => {
    const card = new Rect({x: (i - 1.5) * PITCH, y: 60, width: W, height: H, radius: 14, fill: '#4A3A18', stroke: WRITE, lineWidth: 3, opacity: 0, layout: true, direction: 'column', padding: 36, gap: 24});
    const tag = new Txt({text: 'CAUSE', fontFamily: MONO, fontWeight: 700, fontSize: 24, fill: WRITE});
    const head = new Txt({text: c.cause, fontFamily: SANS, fontWeight: 700, fontSize: 44, fill: TEXT, textWrap: true, width: W - 72});
    const body = new Txt({text: c.causeBody, fontFamily: SANS, fontSize: 30, fill: TEXT, textWrap: true, width: W - 72});
    card.add([tag, head, body]);
    view.add(card);
    return {card, tag, head, body};
  });

  yield* title.opacity(1, 0.5);
  yield* all(...faces.map((f, i) => chain(waitFor(i * 0.15), f.card.opacity(1, 0.4))));

  yield* until(3);
  for (let i = 0; i < CARDS.length; i++) {
    const {card, tag, head, body} = faces[i];
    yield* card.scale.x(0, 0.3, easeInOutCubic);
    tag.text('FIX'); tag.fill(HIT); head.text(CARDS[i].fix); body.text(CARDS[i].fixBody);
    card.fill('#1D4540'); card.stroke(ACCENT);
    yield* card.scale.x(1, 0.3, easeInOutCubic);
    yield* until(3 + (i + 1) * 2.8);
  }
  yield* until(15);
});
