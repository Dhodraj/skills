import {Txt} from '@revideo/2d';
import {createRef} from '@revideo/core';
import sg4 from '@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?url';
import sg7 from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2?url';
import jb4 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2?url';
import jb7 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2?url';

export const BG = '#0A0B0D', TEXT = '#EDEEF0', ACCENT = '#5FB3AA', HIT = '#7BD88F', WRITE = '#F2C46D';
export const SANS = 'Space Grotesk', MONO = 'JetBrains Mono';
export const DIM = '#3A3F48', EMPTY = '#14161A', LINE = '#2A2E35', GREY = '#8A8F98';
export const dollars = (v: number) => `$${v.toFixed(2)}`;

export function* loadFonts() {
  const fonts = [
    new FontFace(SANS, `url(${sg4})`, {weight: '400'}), new FontFace(SANS, `url(${sg7})`, {weight: '700'}),
    new FontFace(MONO, `url(${jb4})`, {weight: '400'}), new FontFace(MONO, `url(${jb7})`, {weight: '700'}),
  ];
  yield Promise.all(fonts.map(async f => { await f.load(); document.fonts.add(f); }));
}

export function makeCaption(view: {add: (n: any) => any}) {
  const ref = createRef<Txt>();
  view.add(<Txt ref={ref} text={''} fontFamily={SANS} fontWeight={400} fontSize={44} fill={TEXT} y={420} width={1700} textWrap textAlign={'center'} opacity={0} />);
  return ref;
}
