// Draws every scene of a page on one shared canvas and ties each table row to its 3D part.
(() => {
  const T = THREE, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 900, stages = {}, problems = [];
  const root = document.documentElement, canvas = document.getElementById('gl');
  const colour = { navy: 0x0d2d6b, blue: 0x2f6be0, sky: 0xbcd0f5, green: 0x2fb67c, violet: 0x7a5cf5, amber: 0xf0a21a, red: 0xd6455b, grey: 0xc3cede, white: 0xffffff };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // ---- shapes: each returns a mesh centred on its own origin
  const paint = (c, o = {}) => new T.MeshStandardMaterial({ color: colour[c] ?? c, roughness: .62, metalness: .04, ...o });
  const mesh = (g, c, o) => { const m = new T.Mesh(g, paint(c, o)); m.castShadow = m.receiveShadow = !(o && o.transparent); return m; };
  const shape = {
    box: (w, h, d, c, o) => mesh(new T.RoundedBoxGeometry(w, h, d, 3, Math.min(.08, w / 2.01, h / 2.01, d / 2.01)), c, o),
    cylinder: (r, h, c, o) => mesh(new T.CylinderGeometry(r, r, h, 40), c, o),
    cone: (r, h, c, o) => mesh(new T.ConeGeometry(r, h, 32), c, o),
    ball: (r, c, o) => mesh(new T.SphereGeometry(r, 28, 20), c, o),
    ring: (r, thick, c, o) => mesh(new T.TorusGeometry(r, thick, 16, 60), c, o),
    tube: (points, r, c, o) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => V(...p)), false, 'catmullrom', .15), 90, r, 10), c, o),
    arrow: (points, r, c) => {
      const curve = new T.CatmullRomCurve3(points.map(p => V(...p)), false, 'catmullrom', .15), g = new T.Group(), head = shape.cone(r * 3, r * 7, c);
      head.position.copy(curve.getPoint(1)); head.quaternion.setFromUnitVectors(V(0, 1), curve.getTangent(1));
      g.add(shape.tube(points, r, c), head); return g;
    },
    glass: (w, h, d, c) => shape.box(w, h, d, c, { transparent: true, opacity: .28, depthWrite: false }),
    group: (...parts) => { const g = new T.Group(); g.add(...parts); return g; },
  };
  const at = (object, x, y, z) => { object.position.set(x, y, z); return object; };

  // ---- one scene per section
  function scene(id, make, { yaw = .6, pitch = .5 } = {}) {
    const section = document.getElementById(id), el = section && section.querySelector('.stage');
    if (!el) return problems.push(`scene "${id}" has no section with a picture`);
    if (stages[id]) return problems.push(`scene "${id}" is written twice`);
    stages[id] = { id, section, el, make, home: { yaw, pitch, zoom: 1 }, yaw, pitch, zoom: 1, shown: { yaw, pitch, zoom: 1 }, labels: [], parts: {}, targets: new Map(), scene: new T.Scene(), camera: new T.PerspectiveCamera(32, 1, .1, 1000) };
  }

  function build(s) {
    const data = PAGE.sections.find(x => x.id === s.id), rows = data.rows, body = s.body = new T.Group();
    s.scene.add(body);
    const api = {
      rows,
      add: (...o) => { body.add(...o); return o[0]; },
      floor: (w, d, c = 'white') => api.add(at(shape.box(w, .3, d, c), 0, -.15, 0)),
      // the object for the rows with this key; its label and tooltip come from the table
      part: (key, object, { label = true, minor = false } = {}) => {
        const row = rows.find(r => r.key === key);
        if (!row) { problems.push(`${s.id}: part "${key}" has no table row`); return object; }
        if (s.parts[key]) problems.push(`${s.id}: part "${key}" is drawn twice; group its pieces`);
        if (!object.parent) body.add(object);
        s.parts[key] = object; object.traverse(m => { m.userData.key = key; });
        if (label) api.label(label === true ? undefined : label, object, { minor });
        return object;
      },
      // text that follows an object or stands at a point; minor ones are left out on a phone
      label: (text, target, { minor = false } = {}) => {
        const e = document.createElement('div'); e.className = 'label' + (minor ? ' minor' : ''); e.textContent = text ?? rows.find(r => r.key === target.userData.key).cells[0]; s.el.append(e);
        s.labels.push({ e, key: target.userData?.key, own: text === undefined, target: Array.isArray(target) ? V(...target) : target });
      },
      // a length in proportion to the row's "value"; the largest value in the section gets `longest`
      size: (row, longest) => {
        if (row.value === undefined) { problems.push(`${s.id}: row "${row.cells[0]}" has no value to draw`); return 1; }
        return Math.max(.02, row.value / Math.max(...rows.map(r => r.value ?? 0)) * longest);
      },
      onView: f => { s.onView = f; },
      move: (object, x, y, z) => { s.targets.set(object, V(x, y, z)); },
      show: (object, yes) => { object.visible = yes; },
      tint: (object, c) => object.traverse(m => m.material && m.material.color.set(colour[c] ?? c)),
      onFrame: f => { s.onFrame = f; },
    };
    s.make(api);

    // the camera frames everything that any view can show
    const bounds = new T.Box3(), settle = () => { s.targets.forEach((p, o) => o.position.copy(p)); body.updateMatrixWorld(true); body.traverseVisible(m => m.isMesh && bounds.expandByObject(m)); };
    settle();
    const views = data.views; s.showView = v => {
      const now = rows.filter(r => !r.view || r.view === v); s.onView(v, now);
      for (const l of s.labels) { const r = l.own && now.find(r => r.key === l.key); if (r) l.e.textContent = r.cells[0]; }
    };
    if (s.onView && !views.length) problems.push(`${s.id}: the scene has views but the section has no buttons`);
    if (views.length && !s.onView) problems.push(`${s.id}: the section has buttons but the scene has no onView`);
    if (s.onView) [...views.slice(1), views[0], ...(s.view ? [s.view] : [])].forEach(v => { s.showView(v); settle(); });
    s.look = bounds.getCenter(V()); s.half = bounds.getSize(V()).multiplyScalar(.5);

    const reach = s.half.length() + 2, sun = new T.DirectionalLight(0xffffff, 2.2);
    sun.position.copy(s.look).add(V(.45, .9, .55).multiplyScalar(reach * 2)); sun.target.position.copy(s.look); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: .1, far: reach * 4 });
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006;
    s.scene.add(new T.HemisphereLight(0xffffff, 0xb9c8e6, 2.1), sun, sun.target);

    s.pin = shape.cone(.24, .6, 'amber'); s.pin.rotation.x = Math.PI; s.pin.castShadow = false; s.pin.visible = false; s.scene.add(s.pin);
    s.dot = shape.ball(.26, 'amber'); s.dot.visible = false; s.scene.add(s.dot);
    for (const r of rows) for (const k of r.from ? [r.from, r.to] : [r.key]) if (k && !s.parts[k]) problems.push(`${s.id}: table row "${r.cells[0]}" needs part "${k}", which is not drawn`);
  }

  // ---- table rows and parts
  const boxOf = o => { const b = new T.Box3(); o.updateWorldMatrix(true, true); o.traverseVisible(m => { if (m.isMesh) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); return b; };
  const topOf = o => { const b = boxOf(o); return b.getCenter(V()).setY(b.max.y); };
  const rowsShown = s => [...s.section.querySelectorAll('tbody tr')].filter(r => !r.closest('[hidden]'));
  function mark(s, key) {
    rowsShown(s).forEach(r => r.toggleAttribute('data-on', r.dataset.key === key));
    s.pinned = s.parts[key]; s.trip = null; if (s.body) { s.pin.visible = !!s.pinned; s.dot.visible = false; }
  }
  function stepTo(s, row) {                       // moves the dot along one step row
    mark(s, null); row.toggleAttribute('data-on', true);
    const from = s.parts[row.dataset.from], to = s.parts[row.dataset.to]; if (!from || !to) return;
    s.dot.visible = true; s.trip = { from, to, u: calm ? 1 : 0 };
  }
  function play(s, button) {
    const steps = rowsShown(s).filter(r => r.dataset.from), stop = () => { clearInterval(s.playing); s.playing = 0; button.textContent = 'Play the steps'; };
    if (s.playing) return stop();
    let i = 0; const next = () => i < steps.length ? stepTo(s, steps[i++]) : stop();
    button.textContent = 'Stop'; s.playing = setInterval(next, 2000); next();
  }

  // ---- what is under a point of the picture
  const ray = new T.Raycaster();
  function hit(s, x, y) {
    ray.setFromCamera(new T.Vector2(x / s.el.clientWidth * 2 - 1, 1 - y / s.el.clientHeight * 2), s.camera);
    const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const shown = new Set(rowsShown(s).map(r => r.dataset.key)); let glass;
    for (const { object } of ray.intersectObject(s.body, true)) {     // nearest first; the eye goes through glass and stops at anything solid
      if (!seen(object)) continue; const key = shown.has(object.userData.key) ? object.userData.key : undefined;
      if (!object.material.transparent) return key || glass; glass ||= key;
    }
    return glass;
  }

  function wire(s) {
    const { el, section } = s, tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; el.append(tip);
    const zoom = document.createElement('div'); zoom.className = 'zoom';
    zoom.innerHTML = '<button type="button" aria-label="Zoom out">&minus;</button><button type="button" aria-label="Zoom in">+</button><button type="button">Reset</button>';
    el.append(zoom); const [out, into, reset] = zoom.children, by = f => { s.zoom = clamp(s.zoom * f, .35, 1.8); };
    out.onclick = () => by(1.25); into.onclick = () => by(.8); reset.onclick = () => Object.assign(s, s.home);
    const point = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    let drag = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch, far: 0 }; if (e.pointerType !== 'touch') el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far < 6) return; s.yaw = drag.yaw - dx * .007; s.pitch = clamp(drag.pitch + dy * .005, .05, 1.45); tip.hidden = true; return; }
      const [x, y] = point(e), key = s.body && hit(s, x, y); el.style.cursor = key ? 'pointer' : 'grab'; tip.hidden = !key; if (!key) return;
      const row = rowsShown(s).find(r => r.dataset.key === key); tip.textContent = row.cells[0].textContent + ': ' + [...row.cells].slice(1).map(c => c.textContent).join(' · '); tip.style.left = clamp(x + 14, 8, Math.max(8, el.clientWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.max(8, y - 14) + 'px';
    });
    el.addEventListener('pointerup', e => { if (drag && drag.far < 6 && s.body) { const key = hit(s, ...point(e)); if (key) mark(s, key); } drag = null; });
    el.addEventListener('pointercancel', () => { drag = null; }); el.addEventListener('pointerleave', () => { tip.hidden = true; });
    el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); by(Math.exp(e.deltaY * .01)); }, { passive: false });
    el.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k || e.target !== el) return; e.preventDefault(); s.yaw += k[0]; s.pitch = clamp(s.pitch + k[1], .05, 1.45); });

    section.querySelectorAll('tr[data-key], tr[data-from]').forEach(r => {
      const go = () => r.dataset.from ? stepTo(s, r) : mark(s, r.dataset.key); r.tabIndex = 0; r.onclick = go;
      r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    const playButton = section.querySelector('.play'); if (playButton) playButton.onclick = () => play(s, playButton);
    const buttons = [...section.querySelectorAll('.views button')];
    buttons.forEach(b => { b.onclick = () => {
      if (s.playing) play(s, playButton);
      buttons.forEach(x => x.setAttribute('aria-pressed', x === b)); section.querySelectorAll('[data-view]').forEach(t => { t.hidden = t.dataset.view !== b.dataset.v; });
      s.view = b.dataset.v; if (!s.body) return; mark(s, null); s.onView && s.showView(b.dataset.v);
    }; });
  }

  // ---- camera: the distance at which the whole object fits its box from the first view
  const place = (s, yaw, pitch, d) => { s.camera.position.set(s.look.x + d * Math.sin(yaw) * Math.cos(pitch), s.look.y + d * Math.sin(pitch), s.look.z + d * Math.cos(yaw) * Math.cos(pitch)); s.camera.lookAt(s.look); s.camera.updateMatrixWorld(); };
  function fit(s) {
    let near = 1, far = 800; const q = V();
    for (let i = 0; i < 22; i++) {
      const d = (near + far) / 2; place(s, s.home.yaw, s.home.pitch, d); let inside = true;
      for (let c = 0; c < 8; c++) { q.set(s.look.x + (c & 1 ? 1 : -1) * s.half.x, s.look.y + (c & 2 ? 1 : -1) * s.half.y, s.look.z + (c & 4 ? 1 : -1) * s.half.z).project(s.camera); if (Math.abs(q.x) > .96 || Math.abs(q.y) > .84 || q.z > 1) inside = false; }
      inside ? far = d : near = d;
    }
    return far;
  }

  let renderer, last = 0;
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden) return;
    const t = ms / 1000, dt = Math.min(.05, t - last); last = t; const k = calm ? 1 : 1 - Math.exp(-7 * dt);
    renderer.setScissor(0, 0, innerWidth, innerHeight); renderer.clear();
    for (const s of Object.values(stages)) {
      const b = s.el.getBoundingClientRect(); if (b.bottom <= 0 || b.top >= innerHeight || !b.width) continue;
      if (!s.body) build(s);
      const size = b.width + 'x' + b.height; if (s.size !== size) { s.size = size; s.camera.aspect = b.width / b.height; s.camera.updateProjectionMatrix(); s.far = fit(s); }
      for (const a of ['yaw', 'pitch', 'zoom']) s.shown[a] += (s[a] - s.shown[a]) * k;
      s.targets.forEach((p, o) => o.position.lerp(p, k)); if (!calm && s.onFrame) s.onFrame(t, dt);
      if (s.pinned) { s.pin.position.copy(topOf(s.pinned)); s.pin.position.y += .65; s.pin.visible = s.pinned.visible && !boxOf(s.pinned).isEmpty(); }
      if (s.trip) { const r = s.trip; r.u = Math.min(1, r.u + dt / 1.3); const u = r.u * r.u * (3 - 2 * r.u); s.dot.position.copy(topOf(r.from).lerp(topOf(r.to), u)); s.dot.position.y += .35 + Math.sin(u * Math.PI) * 1.5; }
      place(s, s.shown.yaw, s.shown.pitch, s.far * s.shown.zoom);
      for (const l of s.labels) {
        const fixed = l.target.isVector3, p = (fixed ? l.target.clone() : topOf(l.target)).project(s.camera);
        if (!fixed) { const o = boxOf(l.target), q = V(); if (o.isEmpty()) p.z = NaN; for (let c = 0; c < 8; c++) p.y = Math.max(p.y, q.set(c & 1 ? o.max.x : o.min.x, c & 2 ? o.max.y : o.min.y, c & 4 ? o.max.z : o.min.z).project(s.camera).y); }   // above the whole object
        l.e.hidden = !(p.z <= 1) || (!fixed && !l.target.visible);
        l.e.style.transform = `translate(-50%,${fixed ? '-50%' : '-115%'}) translate(${((p.x + 1) / 2 * b.width).toFixed(1)}px,${((1 - p.y) / 2 * b.height).toFixed(1)}px)`;
      }
      renderer.setViewport(b.left, innerHeight - b.bottom, b.width, b.height); renderer.setScissor(b.left, innerHeight - b.bottom, b.width, b.height); renderer.render(s.scene, s.camera);
    }
  }

  function start() {
    for (const x of PAGE.sections) if (x.picture && !stages[x.id]) problems.push(`section "${x.id}" has no scene`);
    try { renderer = new T.WebGLRenderer({ canvas, antialias: !small, alpha: true }); } catch { root.classList.add('no3d'); return; }
    canvas.addEventListener('webglcontextlost', () => root.classList.add('no3d'));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setScissorTest(true); renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = !small; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const size = () => renderer.setSize(innerWidth, innerHeight, false); size(); addEventListener('resize', size);
    Object.values(stages).forEach(wire); requestAnimationFrame(frame);
  }

  // a point of the picture where the reader can click this part, for check.mjs
  function spot(id, key) { const s = stages[id], w = s.el.clientWidth, h = s.el.clientHeight; for (let y = 6; y < h; y += 8) for (let x = 6; x < w; x += 8) if (hit(s, x, y) === key) { const b = s.el.getBoundingClientRect(); if (!document.elementFromPoint(b.left + x, b.top + y)?.closest('button')) return [b.left + x, b.top + y]; } return null; }
  // true when the row's amount is 0, so there is rightly nothing to see
  const none = (id, key) => boxOf(stages[id].parts[key]).isEmpty() && rowsShown(stages[id]).some(r => r.dataset.key === key && r.dataset.value === '0');
  window.Show = { scene, shape, at, start, problems, spot, clear: id => { mark(stages[id], null); stages[id].el.querySelector('.tip').hidden = true; }, none };
})();
