scene('stations', s => {
  const places = { hill: [-4, 'blue'], market: [0, 'violet'], harbour: [4, 'green'] };
  const tallest = 38, bike = 5 / tallest;          // one slab is one bike, so a stack is its count
  s.floor(12, 5);
  const stacks = {};
  for (const [key, [x, colour]] of Object.entries(places)) {
    const slabs = Array.from({ length: tallest }, (_, i) => at(shape.box(1.7, bike * .8, 1.7, colour), 0, bike * (i + .5), 0));
    stacks[key] = slabs;
    s.part(key, at(shape.group(...slabs), x, 0, 0));
  }
  s.onView((view, rows) => {
    for (const r of rows) stacks[r.key].forEach((slab, i) => s.show(slab, i < r.value));
  });
});

scene('van', s => {
  s.floor(12, 8);
  s.part('depot', at(shape.group(shape.box(2.6, 1.2, 2, 'grey'), at(shape.box(2.9, .25, 2.3, 'navy'), 0, .7, 0)), -3.8, .6, 2.2));
  const dock = (x, z, colour) => at(shape.group(shape.box(3, .2, 1.4, colour), ...[-1, 0, 1].map(i => at(shape.box(.16, 1, .16, colour), i, .55, 0))), x, .1, z);
  s.part('harbour', dock(3.8, 2.2, 'green'));
  s.part('hill', dock(0, -2.4, 'blue'));
  s.add(shape.arrow([[-2.2, .1, 2.2], [2, .1, 2.2]], .06, 'navy'));
  s.add(shape.arrow([[3.4, .1, 1.2], [1.4, .1, -1.4]], .06, 'navy'));
  s.add(shape.arrow([[-1.4, .1, -1.4], [-3.4, .1, .8]], .06, 'navy'));
});
