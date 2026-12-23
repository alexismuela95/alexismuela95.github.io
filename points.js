// 26,500 points, one for each test of the dam. Each scene gives them a place inside its frame.
// When they arrive, the original image appears in the same place. The scroll moves everything.
(() => {
  const SIDE = document.documentElement.lang === "es" ? "38,5 m" : "38.5 m", TOTAL = 26500, $ = (s, e = document) => e.querySelector(s);
  if ($("#next")) $("#next svg").innerHTML = DRAWINGS.letters.map((p, n) => `<path class="${n % 20 === 12 ? "o" : ""}" d="M${p.map(q => q.join(" ")).join("L")}"/>`).join("");
  document.querySelectorAll("#path li").forEach(li => {
    const [from, to] = [li.dataset.from, li.dataset.to].map(y => (y - 2017.6) / 9.4 * 100);
    li.style.setProperty("--x", from + "%"); li.style.setProperty("--w", to - from + "%"); li.classList.toggle("late", from > 48);
  });
  const canvas = $("#points"), gl = canvas.getContext("webgl", {antialias: false, alpha: false});
  if (!gl) return;  // the page works without the drawing
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, beside = matchMedia("(min-width: 900px) and (min-height: 501px)");
  const random = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(TOTAL);
  const GREY = [140, 140, 140], LIGHT = [216, 216, 216], BLUE = [59, 180, 210], INK = [240, 240, 240];
  const mix = (a, b, t) => a + (b - a) * t, limit = t => Math.min(1, Math.max(0, t)), ease = t => (t = limit(t)) * t * (3 - 2 * t);
  const list = make => Array.from({length: TOTAL}, (_, n) => make(n));

  // Points: [x, y, z, colour, delay]. x and y go from -0.5 to 0.5 in the frame, with y up
  const along = (lines, count) => {
    const ends = [];
    let sum = 0;
    lines.forEach(l => ends.push(sum += Math.hypot(l[3] - l[0], l[4] - l[1], l[5] - l[2])));
    const found = [];
    for (let n = 0, k = 0; n < count; n++) {
      const at = (n + .5) / count * sum;
      while (ends[k] < at) k++;
      const l = lines[k], t = 1 - (ends[k] - at) / (ends[k] - (ends[k - 1] || 0));
      found.push([mix(l[0], l[3], t), mix(l[1], l[4], t), mix(l[2], l[5], t), l[6]]);
    }
    return found;
  };

  const universe = () => list(() => {
    let y;
    do y = random() - .5; while (random() > .06 + Math.max(0, y + .05) * 2.4);  // few points behind the text, which is below
    return [random() - .5, y, 0, random() < .04 ? BLUE : [112, 112, 112]];
  });

  const chart = () => {  // one column of points for each month
    const found = [], across = 10, highest = Math.ceil(1510 / across), ramp = t => GREY.map((g, i) => Math.round(mix(g, BLUE[i], t)));
    DRAWINGS.months.forEach((parts, m) => {
      let n = 0;
      parts.forEach(([count, level]) => { for (let i = 0; i < count; i++, n++) found.push([(m + .11 + .78 * (n % across + .5) / across) / 44 - .5, Math.floor(n / across) / highest - .5, 0, ramp(level / 6), limit(m / 44 * .8 + random() * .2)]); });
    });
    while (found.length > TOTAL) found.splice(Math.floor(random() * found.length), 1);
    return found;
  };

  // The bridge, in metres, with the measures of the drawings. x is the distance to the middle
  const bridge = (() => {
    const TOP = 182, joints = [0];
    const steps = (from, sign, sizes) => { let x = from; return sizes.map(s => x += s * sign); };
    const river = [3, ...Array(10).fill(2.5), ...Array(7).fill(3)], land = [3, ...Array(10).fill(2.5), ...Array(7).fill(1.5)];
    const right = [...steps(50, 1, land).reverse(), 50, ...steps(50, -1, river)].reverse();
    const depth = x => { const d = Math.abs(Math.abs(x) - 50), long = Math.abs(x) < 50 ? 46 : 35.5; return 2.51 + 2.49 * (1 - limit((d - 3) / long)) ** 2; };
    const lines = [], add = (a, b, colour) => lines.push([...a, ...b, colour]);
    const ring = x => { const d = TOP - depth(x); return [[x, TOP, -6.75], [x, TOP, 6.75], [x, TOP - .4, 6.75], [x, TOP - .9, 3.5], [x, d, 3.5], [x, d, -3.5], [x, TOP - .9, -3.5], [x, TOP - .4, -6.75]]; };
    const box = (x0, x1, y0, y1, z, colour) => {
      const c = [[x0, -z], [x1, -z], [x1, z], [x0, z]];
      c.forEach((p, i) => { const q = c[(i + 1) % 4]; [y0, y1].forEach(y => add([p[0], y, p[1]], [q[0], y, q[1]], colour)); add([p[0], y0, p[1]], [p[0], y1, p[1]], colour); });
    };
    for (const s of [1, -1]) {
      const xs = right.map(x => x * s);
      xs.forEach((x, i) => {
        const a = ring(x), last = i === 0;
        a.forEach((p, k) => { add(p, a[(k + 1) % 8], last ? BLUE : LIGHT); if (i) add(ring(xs[i - 1])[k], p, LIGHT); });
      });
      box(46.15 * s, 53.85 * s, 176, 177, 3.2, GREY); box(46.5 * s, 53.5 * s, 169.49, 176, 3.5, LIGHT); box(45.5 * s, 54.5 * s, 167, 169.49, 5, GREY); box(88.5 * s, 90.5 * s, 177.6, 182, 6.75, GREY);
    }
    const a = ring(-1), b = ring(1);
    a.forEach((p, k) => add(p, b[k], BLUE));
    return lines.map(l => [l[0] / 184, (l[1] - 175) / 184, l[2] / 184, l[3] / 184, (l[4] - 175) / 184, l[5] / 184, l[6]]);
  })();
  const model = () => along(bridge, TOTAL).map(p => [...p, limit(Math.abs(Math.abs(p[0] * 184) - 50) / 50)]);  // it grows from the two piers

  const image = name => () => {
    const {palette, data} = DRAWINGS[name], bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0)), place = new Uint16Array(bytes.buffer, 0, TOTAL * 2);
    return list(n => [place[n * 2] / 65535 - .5, .5 - place[n * 2 + 1] / 65535, 0, palette[bytes[TOTAL * 4 + n]]]);
  };
  const letters = () => along(DRAWINGS.letters.flatMap((p, n) => p.slice(1).map((q, i) => [p[i][0], p[i][1], 0, q[0], q[1], 0, n % 20 === 12 ? BLUE : LIGHT])), TOTAL).map(([x, y, z, c]) => [x / 1000 - .5, .5 - y / 300, 0, c]);
  const page = () => list(() => [random() - .5, random() - .5, 0, INK]);
  const path = () => {  // the bars of the page
    const frame = $("#path .frame").getBoundingClientRect(), bars = [...document.querySelectorAll("#path li")].map(li => [$("i", li).getBoundingClientRect(), li.matches(".now") ? BLUE : GREY]);
    const area = bars.reduce((sum, [b]) => sum + b.width * b.height, 0), found = [];
    bars.forEach(([b, colour]) => { for (let n = Math.ceil(TOTAL * b.width * b.height / area); n--;) found.push([(b.left + random() * b.width - frame.left) / frame.width - .5, .5 - (b.top + random() * b.height - frame.top) / frame.height, 0, colour]); });
    return found.slice(0, TOTAL);
  };

  // Lengths in screens: how long the points travel, and how long the scene stays
  const scenes = [
    {id: "start", make: universe, size: 1.6, travel: 0, stay: .35},
    {id: "article", make: chart, size: 1.8, travel: 1.1, stay: .9, crisp: true},
    {id: "bridge", make: model, size: 1.4, travel: 1.2, stay: 1.8, spread: 1.4},
    {id: "quito", make: image("quito"), size: 1.5, travel: 1.1, stay: 2.6, crisp: true},
    {id: "interlagos", make: image("interlagos"), size: 1.6, travel: 1.1, stay: 1.3, crisp: true},
    {id: "next", make: letters, size: 1.6, travel: 1.1, stay: .9, crisp: true},
    {id: "book", make: page, size: 2.6, travel: 1, stay: .8, crisp: true},
    {id: "path", make: path, size: 1.6, travel: 1.05, stay: 0},
  ].filter(s => document.getElementById(s.id));  // only the scenes of this page
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const load = scene => {
    const points = scene.make().map(p => [p[0] + random() * .12, p]).sort((a, b) => a[0] - b[0]);
    const place = new Float32Array(TOTAL * 3), colour = new Uint8Array(TOTAL * 4), delay = new Float32Array(TOTAL);
    points.forEach(([, [x, y, z, c, d]], n) => { place.set([x, y, z], n * 3); colour.set([...c, 255], n * 4); delay[n] = d ?? random(); });
    Object.assign(scene, {place: buffer(place), colour: buffer(colour), delay: buffer(delay)});
  };

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, `
    attribute vec3 from, to; attribute vec4 fromColour, toColour; attribute float delay;
    uniform vec4 fromFit, toFit; uniform vec3 fromTurn, toTurn; uniform vec2 screen, pointer, sizes; uniform float part, spread, ratio, seen, time, loose; varying vec4 colour;
    vec2 put(vec3 p, vec4 fit, vec3 turn) {
      p.xy = mat2(cos(turn.z), sin(turn.z), -sin(turn.z), cos(turn.z)) * p.xy;
      p.xz = mat2(cos(turn.x), sin(turn.x), -sin(turn.x), cos(turn.x)) * p.xz;
      p.yz = mat2(cos(turn.y), sin(turn.y), -sin(turn.y), cos(turn.y)) * p.yz;
      return p.xy / (1. + p.z) * fit.xy + fit.zw;
    }
    void main() {
      float t = clamp(part * (1. + spread) - delay * spread, 0., 1.); t = t * t * (3. - 2. * t);
      vec2 at = mix(put(from, fromFit, fromTurn), put(to, toFit, toTurn), t);
      at += sin(3.1416 * t) * 55. * vec2(cos(delay * 400. + from.x * 90.), sin(delay * 700. + from.y * 90.));
      at += loose * 8. * vec2(sin(time * .4 + delay * 90.), cos(time * .3 + delay * 130.));
      vec2 away = at - pointer; float far = length(away);
      at += away / max(far, 1.) * 34. * smoothstep(110., 0., far) * seen;
      gl_Position = vec4(at.x / screen.x * 2. - 1., 1. - at.y / screen.y * 2., 0., 1.);
      gl_PointSize = max(1., mix(sizes.x, sizes.y, t) * ratio);
      colour = vec4(mix(vec3(.106), mix(fromColour, toColour, t).rgb, seen), 1.);
    }`], [gl.FRAGMENT_SHADER, "precision mediump float; varying vec4 colour; void main() { gl_FragColor = colour; }"]].forEach(([kind, text]) => {
    const shader = gl.createShader(kind); gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  document.documentElement.classList.add("moving");
  const at = Object.fromEntries(["from", "to", "fromColour", "toColour", "delay"].map(n => [n, gl.getAttribLocation(program, n)]));
  const set = Object.fromEntries(["fromFit", "toFit", "fromTurn", "toTurn", "screen", "pointer", "sizes", "part", "spread", "ratio", "seen", "time", "loose"].map(n => [n, gl.getUniformLocation(program, n)]));
  Object.values(at).forEach(n => gl.enableVertexAttribArray(n));
  const pick = (name, b, size, kind, whole) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(at[name], size, kind, whole, 0, 0); };

  let width, height, ratio, position = scrollY, pointer = [-9999, -9999], waiting = false;
  scenes.forEach(s => { s.section = document.getElementById(s.id); s.stage = $(".stage", s.section); s.frame = $(".frame", s.section); });
  const FADE = .22, drawing = $("#model"), pen = drawing.getContext("2d");

  const fit = s => {
    const b = s.frame.getBoundingClientRect(), flat = s.id === "bridge";
    return [b.width, flat ? -b.width : -b.height, b.left + b.width * (.5 + turn(s)[0] * .11), b.top + b.height / 2];
  };
  const turn = s => {
    if (s.id !== "bridge" || calm) return [0, 0, 0];
    const t = 1 - ease((s.hold - .15) / .5);
    return [.8 * t, -.2 * t, 0];
  };

  // The camera: it approaches the image, travels along it and returns
  const ROUTE = {quito: [[.6, .1], [.6, .3], [.5, .42], [.32, .58], [.22, .76], [.13, .9]], interlagos: [[.12, .5], [.3, .5], [.5, .5], [.7, .5], [.88, .5]]};
  const camera = s => {
    const route = ROUTE[s.id], wide = beside.matches;
    if (!route || calm || s.id === "interlagos") return;
    const zoom = s.id === "quito" ? (wide ? 2 : 2.4) : 2.6, near = ease((s.hold - .12) / .16) * (1 - ease((s.hold - .8) / .16));
    const step = limit((s.hold - .26) / .54) * (route.length - 1), k = Math.min(route.length - 2, Math.floor(step)), x = mix(route[k][0], route[k + 1][0], step - k), y = mix(route[k][1], route[k + 1][1], step - k);
    const scale = mix(1, zoom, near), target = s.id === "interlagos" ? (s.frame.firstElementChild || s.frame) : s.frame;
    const maxShift = (scale - 1) / 2, dx = s.id === "interlagos" ? Math.max(-maxShift, Math.min(maxShift, (.5 - x) * scale)) * 100 * near : (.5 - x) * 100 * scale * near, dy = s.id === "interlagos" ? Math.max(-maxShift, Math.min(maxShift, (.5 - y) * scale)) * 100 * near : (.5 - y) * 100 * scale * near;
    target.style.transform = near ? `translate(${dx}%,${dy}%) scale(${scale})` : "";
  };

  function wire(s, seen) {  // the same bridge, with lines
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, width, height);
    if (!seen) return;
    const [w, , cx, cy] = fit(s), [yaw, pitch] = turn(s), [c, n, d, e] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const put = (x, y, z) => { const x1 = c * x - n * z, z1 = n * x + c * z, y1 = d * y - e * z1, z2 = e * y + d * z1; return [cx + x1 / (1 + z2) * w, cy - y1 / (1 + z2) * w]; };
    pen.lineWidth = width < 900 ? .6 : 1;
    for (const colour of [GREY, LIGHT, BLUE]) {
      pen.beginPath(); pen.strokeStyle = `rgba(${colour},${seen * (colour === BLUE ? 1 : .62)})`;
      bridge.forEach(l => { if (l[6] === colour) { pen.moveTo(...put(l[0], l[1], l[2])); pen.lineTo(...put(l[3], l[4], l[5])); } });
      pen.stroke();
    }
    const measures = seen * ease((s.hold - .62) / .12);
    if (!measures) return;
    pen.fillStyle = pen.strokeStyle = `rgba(216,216,216,${measures})`; pen.font = `${width < 900 ? 12 : 15}px "Century Gothic", Outfit, sans-serif`; pen.textAlign = "center";
    const y = put(0, 7 / 184, 0)[1] - 21;
    pen.beginPath();
    [-88.5, -50, 50, 88.5].forEach(x => { const px = put(x / 184, 0, 0)[0]; pen.moveTo(px, y - 5); pen.lineTo(px, y + 5); });
    pen.moveTo(put(-88.5 / 184, 0, 0)[0], y); pen.lineTo(put(88.5 / 184, 0, 0)[0], y); pen.stroke();
    [[-69.25, SIDE], [0, "100 m"], [69.25, SIDE]].forEach(([x, text]) => pen.fillText(text, put(x / 184, 0, 0)[0], y - 13));
  }

  // The stages are the dots. The line connects them from today to the first one
  const line = $("#path .line"), quote = $("#path blockquote");
  const trace = () => {
    const frame = $("#path .frame").getBoundingClientRect(), dots = [...document.querySelectorAll("#path li i")].map(i => { const b = i.getBoundingClientRect(); return [b.left - frame.left, b.top - frame.top + b.height / 2]; }).reverse();
    line.innerHTML = `<path pathLength="1" d="M${dots.map(d => d.join(" ")).join("L")}"/>` + dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("");
  };
  const connect = () => {
    const top = quote.getBoundingClientRect().top + scrollY;
    const startAt = beside.matches ? top - height * 1.02 : $("#path").getBoundingClientRect().top + scrollY - height * .85;
    const last = Math.min(document.documentElement.scrollHeight - height, top - height * (beside.matches ? .66 : .55));
    const first = Math.min(last - 1, startAt), t = calm ? 1 : limit((position - first) / (last - first));
    line.style.setProperty("--left", 1 - t);
    [...line.querySelectorAll("circle")].forEach((c, i, all) => c.classList.toggle("on", t > 0 && t >= i / (all.length - 1) - .02));
  };

  function draw(now) {
    waiting = false;
    const target = scrollY;
    position = calm || Math.abs(target - position) < .4 || Math.abs(target - position) > height * 4 ? target : mix(position, target, .16);
    let n = 0;
    while (n < scenes.length - 1 && position >= scenes[n + 1].start) n++;
    const showAt = beside.matches ? .8 : .35;
    scenes.forEach((s, i) => {
      const tr = s.tr ?? s.travel, st = s.st ?? s.stay;
      s.hold = i < n ? 1 : i > n ? 0 : limit((position - s.start - tr * height) / (st * height || 1));
      s.part = i < n ? 1 : i > n ? 0 : limit((position - s.start) / (tr * height || 1));
      const shown = i === n && s.part >= showAt && (s.hold < 1 || s.id === "path");
      s.stage.classList.toggle("on", s.id === "path" ? i === n && s.part > .35 : shown || (i === 0 && n === 0));
      s.seen = i === n ? ease((s.part - .86) / .14) * (1 - ease((s.hold - .94) / .06)) : 0;
      if (s.crisp) s.stage.style.setProperty("--crisp", s.seen);
      if (i === n || i === n - 1) camera(s);
    });
    const b = scenes[n], a = scenes[Math.max(0, n - 1)], covered = ["quito", "interlagos", "book"].includes(b.id) ? b.seen : 0;
    if (n === scenes.length - 1) connect();
    let part = n ? b.part : 1;
    if (calm) part = part < .5 ? 0 : 1;
    const visible = b.id === "bridge" ? 1 - .72 * b.seen : b.id === "next" ? 1 - b.seen : 1;
    wire(scenes.find(s => s.id === "bridge"), b.id === "bridge" ? b.seen : 0);
    gl.clearColor(27 / 255, 27 / 255, 27 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (covered < 1 || b.hold > .9) {
      pick("from", a.place, 3, gl.FLOAT, false); pick("to", b.place, 3, gl.FLOAT, false); pick("delay", b.delay, 1, gl.FLOAT, false);
      pick("fromColour", a.colour, 4, gl.UNSIGNED_BYTE, true); pick("toColour", b.colour, 4, gl.UNSIGNED_BYTE, true);
      gl.uniform4fv(set.fromFit, fit(a)); gl.uniform4fv(set.toFit, fit(b)); gl.uniform3fv(set.fromTurn, turn(a)); gl.uniform3fv(set.toTurn, turn(b));
      gl.uniform2f(set.screen, width, height); gl.uniform2fv(set.pointer, pointer); gl.uniform2f(set.sizes, a.size, b.size);
      gl.uniform1f(set.part, part); gl.uniform1f(set.spread, b.spread || .5); gl.uniform1f(set.ratio, ratio); gl.uniform1f(set.seen, visible); gl.uniform1f(set.time, now / 1000); gl.uniform1f(set.loose, calm || n > 1 ? 0 : n ? 1 - part : 1);
      gl.drawArrays(gl.POINTS, 0, TOTAL);
    }
    if (position !== target || (n < 2 && !calm && !document.hidden && (n === 0 || b.part < 1))) ask();
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };

  function measure() {
    if (innerWidth === width && Math.abs(innerHeight - height) < 120 && ratio) return ask();  // the bar of the phone browser
    width = document.documentElement.clientWidth; height = scenes[0].stage.offsetHeight; ratio = Math.min(2, devicePixelRatio || 1);
    for (const c of [canvas, drawing]) { c.width = width * ratio; c.height = height * ratio; c.style.height = height + "px"; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    let start = 0;
    const wide = beside.matches;
    scenes.forEach((s, i) => {
      s.tr = wide ? s.travel : (s.travel ? (s.id === "path" ? .45 : .5) : 0);
      s.st = wide ? s.stay : (s.stay ? Math.min(s.stay, s.id === "quito" ? 1.4 : s.id === "bridge" ? 1.1 : .8) : 0);
      s.start = start; start += (s.tr + s.st) * height;
      if (s.id !== "path") s.section.style.height = (s.tr + s.st + (i === scenes.length - 2 ? (wide ? .92 : .45) : 0)) * height + "px";  // the last scene is a normal page and enters from below
    });
    trace(); load(scenes.at(-1)); ask();
  }
  scenes.slice(0, -1).forEach(load);
  measure();
  addEventListener("scroll", ask, {passive: true}); addEventListener("resize", measure); document.addEventListener("visibilitychange", ask);
  document.fonts?.ready.then(() => { trace(); load(scenes.at(-1)); ask(); });
  const arrive = s => s.start + ((s.tr ?? s.travel) + (s.st ?? s.stay) * (s.id === "bridge" ? .7 : .1)) * height;
  if (location.hash) {  // from the other language, in the same scene
    const s = scenes.find(x => "#scene=" + x.id === location.hash);
    if (s) { history.scrollRestoration = "manual"; requestAnimationFrame(() => { scrollTo(0, s.id === "path" ? s.section.offsetTop : s.id === "start" ? 0 : arrive(s)); position = scrollY; ask(); }); }
  }
  $("#language").addEventListener("click", e => { const s = scenes.filter(x => position + 1 >= x.start).at(-1); e.currentTarget.hash = "scene=" + s.id; });
  addEventListener("focusin", e => {  // the keyboard also moves the scenes
    const s = scenes.find(x => x.stage.contains(e.target));
    if (s && s.id !== "path" && !s.stage.matches(".on")) scrollTo(0, s.start + ((s.tr ?? s.travel) + (s.st ?? s.stay) * .5) * height);
  });
  if (!calm && matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", e => { pointer = [e.clientX, e.clientY]; ask(); });
    document.documentElement.addEventListener("pointerleave", () => { pointer = [-9999, -9999]; ask(); });
  }
})();
