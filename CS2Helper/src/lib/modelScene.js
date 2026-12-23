// The 3D map model. Plain three.js, wrapped for React by components/MapModel.jsx.
// Game units: x east, y north, z up. Scene: x east, y up, z south, 1 scene unit = 100 game units.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TYPES } from "./lineups";

const S = 0.01;
const RISE = 1.25; // heights are exaggerated a little so ramps and roofs read clearly
const SMOKE_RADIUS = 1.44; // a CS2 smoke is about 144 units in radius
const REST = { smoke: 2.6, molly: 4, flash: 2, heGrenade: 2.4 }; // seconds of effect before a throw holds still
const EASE = (t) => 1 - Math.pow(1 - t, 3);
const INOUT = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Pixel density steps, shared by every model on the page. See adapt().
const RATIOS = [0.6, 0.8, 1, 1.25, 1.5];
let quality = RATIOS.length - 1;

export class ModelScene {
  constructor(host, { reducedMotion = false, wheelZoom = true, touch = true, angle } = {}) {
    this.host = host;
    this.angle = angle;
    this.reduced = reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    const gl = this.renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    // True when the browser draws 3D on the processor because hardware acceleration is off.
    this.software = /swiftshader|llvmpipe|basic render|software/i.test(chip);
    if (this.software) quality = 0;
    this.setSharpness(RATIOS[quality]);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute("aria-hidden", "true");
    host.prepend(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = !reducedMotion;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = 1.35;
    this.controls.enableZoom = wheelZoom;
    this.controls.enabled = touch || !window.matchMedia("(pointer: coarse)").matches;
    if (!this.controls.enabled || !wheelZoom) this.canvas.style.touchAction = "pan-y";
    this.controls.addEventListener("start", () => {
      this.flight = null;
      this.canvas.style.cursor = "grabbing";
    });
    this.controls.addEventListener("end", () => (this.canvas.style.cursor = ""));
    this.controls.addEventListener("change", () => this.wake());

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.5);
    this.sun = new THREE.DirectionalLight(0xfff1d8, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 3;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.world = new THREE.Group();
    this.fx = new THREE.Group();
    this.scene.add(this.world, this.fx);

    this.pad = { left: 0, right: 0, top: 0, bottom: 0 };
    this.throws = [];
    this.route = null;
    this.tints = new Map();
    this.labels = [];
    this.sizes = new Map();
    // Sizes change once the web font arrives.
    document.fonts?.ready.then(() => {
      this.sizes.clear();
      this.measured = false;
      if (this.geo) this.wake();
    });
    this.visible = true;
    this.clock = performance.now();
    this.puff = puffTexture();
    this.glow = glowTexture();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.viewObserver = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    this.viewObserver.observe(host);

    this.down = null;
    this.onDown = (e) => (this.down = [e.clientX, e.clientY]);
    this.onScroll = () => (this.rect = null);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.onUp = (e) => {
      if (this.down && Math.hypot(e.clientX - this.down[0], e.clientY - this.down[1]) < 6) this.pick(e);
      this.down = null;
    };
    this.onMove = (e) => {
      if (!this.onHoverPlace || e.pointerType === "touch" || e.buttons) return;
      this.pointer = e;
      this.hoverRaf ??= requestAnimationFrame(this.hoverNow);
    };
    this.hoverNow = () => {
      this.hoverRaf = null;
      if (this.dead || !this.pointer) return;
      const hit = this.hit(this.pointer);
      const area = hit?.place?.area ?? null;
      if (area !== this.hovered) {
        this.hovered = area;
        this.onHoverPlace(area);
        this.canvas.style.cursor = area && this.onPickPlace ? "pointer" : "";
      }
    };
    this.onLeave = () => {
      this.pointer = null;
      if (this.hovered) {
        this.hovered = null;
        this.onHoverPlace?.(null);
      }
    };
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointerup", this.onUp);
    this.canvas.addEventListener("pointermove", this.onMove);
    this.canvas.addEventListener("pointerleave", this.onLeave);
    this.resize();
  }

  // ---------- model ----------

  // lower: show only the floors under geo.cutoff (Nuke's B site level)
  setMap(geo, theme, { lower = false } = {}) {
    this.clearModel();
    this.geo = geo;
    this.lower = lower;
    this.shown = lower && geo.cutoff ? geo.tiles.filter((t) => t.z < geo.cutoff) : geo.tiles;
    const [bx0, by0, bx1, by1] = geo.bounds;
    this.ox = (bx0 + bx1) / 2;
    this.oy = (by0 + by1) / 2;
    this.size = Math.max(bx1 - bx0, by1 - by0) * S;

    const zs = this.shown.map((t) => t.z).sort((a, b) => a - b);
    const zLow = zs[Math.floor(zs.length * 0.03)];
    const zHigh = Math.max(zLow + 160, zs[Math.floor(zs.length * 0.97)]);
    // Rooms below the main floor (underpass, tunnels) must not push the whole table up.
    const plinth = zs[Math.floor(zs.length * 0.08)] - 60;
    const low = new THREE.Color(theme.low);
    const high = new THREE.Color(theme.high);

    const verts = this.shown.length * 30;
    const pos = new Float32Array(verts * 3);
    const nor = new Float32Array(verts * 3);
    const col = new Float32Array(verts * 3);
    let at = 0;
    this.boxes = new Float32Array(this.shown.length * 6);
    this.tileVerts = [];
    const c = new THREE.Color();
    const side = new THREE.Color();

    for (const t of this.shown) {
      const x0 = this.X(t.x0);
      const x1 = this.X(t.x1);
      const z0 = this.Z(t.y1);
      const z1 = this.Z(t.y0);
      const top = this.Y(t.z);
      const bot = this.Y(t.bottom === geo.base ? Math.min(plinth, t.z - 24) : t.bottom);
      const k = Math.min(1, Math.max(0, (t.z - zLow) / (zHigh - zLow)));
      c.copy(low).lerp(high, 0.25 + 0.75 * k);
      side.copy(c).multiplyScalar(0.8);
      this.boxes.set([x0, bot, z0, x1, top, z1], this.tileVerts.length * 6);
      const start = at / 3;
      const quad = (a, b, d, e, n, color) => {
        for (const p of [a, b, d, a, d, e]) {
          pos.set(p, at);
          nor.set(n, at);
          col[at] = color.r;
          col[at + 1] = color.g;
          col[at + 2] = color.b;
          at += 3;
        }
      };
      quad([x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0], [0, 1, 0], c);
      quad([x0, bot, z1], [x1, bot, z1], [x1, top, z1], [x0, top, z1], [0, 0, 1], side);
      quad([x1, bot, z0], [x0, bot, z0], [x0, top, z0], [x1, top, z0], [0, 0, -1], side);
      quad([x1, bot, z1], [x1, bot, z0], [x1, top, z0], [x1, top, z1], [1, 0, 0], side);
      quad([x0, bot, z0], [x0, bot, z1], [x0, top, z1], [x0, top, z0], [-1, 0, 0], side);
      this.tileVerts.push([start, at / 3]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    this.baseColor = col.slice();
    this.wantColor = col.slice();
    this.painted = new Set();
    this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.world.add(this.mesh);

    const lines = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(this.outlines(), 3)),
      new THREE.LineBasicMaterial({ color: new THREE.Color(theme.ground).multiplyScalar(0.55), transparent: true, opacity: 0.55 })
    );
    this.world.add(lines);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(this.size * 5, this.size * 5), new THREE.ShadowMaterial({ opacity: 0.32 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = this.Y(plinth) - 0.02;
    floor.receiveShadow = true;
    this.world.add(floor);

    const r = this.size * 0.75;
    this.sun.position.set(-r * 0.75, r * 1.5, -r * 0.55);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r;
    cam.near = 0.1;
    cam.far = r * 4;
    cam.updateProjectionMatrix();
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.hull = outerPoints(this.shown).flatMap(([x, y, z]) => [this.point([x, y, z]), this.point([x, y, Math.min(plinth, z)])]);
    this.controls.minDistance = this.size * 0.25;
    this.controls.maxDistance = this.size * 5;
    this.applyTints(true);
    this.wake();
  }

  X = (x) => (x - this.ox) * S;
  Z = (y) => -(y - this.oy) * S;
  Y = (z) => (z - (this.geo?.base ?? 0)) * S * RISE;
  point = (p, lift = 0) => new THREE.Vector3(this.X(p[0]), this.Y(p[2]) + lift, this.Z(p[1]));

  // Lines only where the floor really ends or steps, so the model reads like a drawing.
  outlines() {
    const out = [];
    const tiles = this.shown;
    const near = (a, b) => Math.abs(a - b) <= 1.5;
    const cut = (segments, lo, hi) => {
      const res = [];
      for (const [a, b] of segments) {
        if (hi <= a || lo >= b) res.push([a, b]);
        else {
          if (lo > a) res.push([a, lo]);
          if (hi < b) res.push([hi, b]);
        }
      }
      return res;
    };
    for (const t of tiles) {
      const edges = { n: [[t.x0, t.x1]], s: [[t.x0, t.x1]], e: [[t.y0, t.y1]], w: [[t.y0, t.y1]] };
      for (const j of this.geo.near[t.i]) {
        const u = this.geo.tiles[j];
        if (Math.abs(u.z - t.z) > 14 || (this.lower && u.z >= this.geo.cutoff)) continue;
        if (u.x0 > t.x1 + 2 || u.x1 < t.x0 - 2 || u.y0 > t.y1 + 2 || u.y1 < t.y0 - 2) continue;
        if (near(u.y0, t.y1)) edges.n = cut(edges.n, u.x0, u.x1);
        if (near(u.y1, t.y0)) edges.s = cut(edges.s, u.x0, u.x1);
        if (near(u.x0, t.x1)) edges.e = cut(edges.e, u.y0, u.y1);
        if (near(u.x1, t.x0)) edges.w = cut(edges.w, u.y0, u.y1);
      }
      const y = this.Y(t.z) + 0.012;
      const h = (segs, gy) => segs.forEach(([a, b]) => out.push(this.X(a), y, this.Z(gy), this.X(b), y, this.Z(gy)));
      const v = (segs, gx) => segs.forEach(([a, b]) => out.push(this.X(gx), y, this.Z(a), this.X(gx), y, this.Z(b)));
      h(edges.n, t.y1);
      h(edges.s, t.y0);
      v(edges.e, t.x1);
      v(edges.w, t.x0);
    }
    return out;
  }

  // tints: Map of area name -> css colour
  setTints(tints) {
    this.tints = tints;
    this.applyTints();
  }

  // Rooms with another floor above them are drawn through that floor when highlighted.
  xray() {
    if (this.ghost) {
      this.world.remove(this.ghost);
      this.ghost.geometry.dispose();
      this.ghost.material.dispose();
      this.ghost = null;
    }
    const pos = [];
    const col = [];
    const c = new THREE.Color();
    for (const t of this.shown) {
      const css = this.tints.get(this.geo.places[t.place]?.area);
      if (!css || !t.covered || this.lower) continue;
      c.set(css);
      const y = this.Y(t.z) + 0.03;
      const [x0, x1, z0, z1] = [this.X(t.x0), this.X(t.x1), this.Z(t.y1), this.Z(t.y0)];
      pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0);
      for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    this.ghost = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthTest: false }));
    this.ghost.renderOrder = 3;
    this.world.add(this.ghost);
  }

  applyTints(instant = false) {
    if (!this.mesh) return;
    this.xray();
    const want = this.wantColor;
    const c = new THREE.Color();
    const touched = new Set(this.painted);
    this.painted = new Set();
    this.shown.forEach((t, n) => {
      const css = this.tints.get(this.geo.places[t.place]?.area);
      if (!css && !touched.has(n)) return;
      touched.add(n);
      const [from, to] = this.tileVerts[n];
      if (!css) {
        want.set(this.baseColor.subarray(from * 3, to * 3), from * 3);
        return;
      }
      this.painted.add(n);
      c.set(css);
      for (let i = from; i < to; i++) {
        const shade = i - from < 6 ? 1 : 0.72;
        want[i * 3] = c.r * shade;
        want[i * 3 + 1] = c.g * shade;
        want[i * 3 + 2] = c.b * shade;
      }
    });
    if (!touched.size) return;
    // Tiles still fading from the previous change keep fading.
    this.painting = this.painting ? new Set([...this.painting, ...touched]) : touched;
    if (instant || this.reduced) this.paint(1);
    this.wake();
  }

  // Moves the colours of the changed tiles towards what they should be, and uploads only those.
  paint(k) {
    const attr = this.mesh.geometry.attributes.color;
    const a = attr.array;
    const b = this.wantColor;
    let left = 0;
    for (const n of this.painting) {
      const [from, to] = this.tileVerts[n];
      for (let i = from * 3; i < to * 3; i++) {
        const d = b[i] - a[i];
        a[i] = k >= 1 ? b[i] : a[i] + d * k;
        left = Math.max(left, Math.abs(d));
      }
      attr.addUpdateRange(from * 3, (to - from) * 3);
    }
    if (k >= 1 || left < 0.01) this.painting = null;
    attr.needsUpdate = true;
  }

  // ---------- camera ----------

  setPad(pad) {
    this.pad = { left: 0, right: 0, top: 0, bottom: 0, ...pad };
    this.resize();
  }

  // Finds the camera position that frames the wanted points in the free part of the canvas.
  pose(kind, spot) {
    let polar = 0.86;
    let azimuth = this.angle ?? -0.42;
    let points = this.hull;
    if (kind === "top") {
      polar = 0.001;
      azimuth = 0;
    } else if (kind === "spot" && spot) {
      polar = 0.74;
      points = spot;
    }
    const cam = new THREE.PerspectiveCamera(this.camera.fov, this.width / this.height, 0.5, 400);
    const target = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const freeX = (1 - this.pad.left - this.pad.right) * 0.94;
    const freeY = (1 - this.pad.top - this.pad.bottom) * 0.9;
    const offset = new THREE.Vector3().setFromSphericalCoords(this.size * 2.4, polar, azimuth);
    const v = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    for (let i = 0; i < 7; i++) {
      cam.position.copy(target).add(offset);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of points) {
        v.copy(p).project(cam);
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
      }
      const half = offset.length() * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      right.setFromMatrixColumn(cam.matrixWorld, 0);
      up.setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, ((x0 + x1) / 2) * half * cam.aspect).addScaledVector(up, ((y0 + y1) / 2) * half);
      offset.multiplyScalar(Math.max((x1 - x0) / 2 / freeX, (y1 - y0) / 2 / freeY));
    }
    return { target, offset };
  }

  fly(kind, { spot, instant = false } = {}) {
    if (!this.geo || !this.width) return;
    const to = this.pose(kind, spot);
    this.view = { kind, spot };
    if (instant || this.reduced) {
      this.controls.target.copy(to.target);
      this.camera.position.copy(to.target).add(to.offset);
      this.flight = null;
      this.controls.update();
    } else {
      const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
      const end = new THREE.Spherical().setFromVector3(to.offset);
      let turn = end.theta - from.theta;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      this.flight = { t: 0, from, end, turn, a: this.controls.target.clone(), b: to.target };
    }
    this.wake();
  }

  // Corner points of a box around some game positions, padded so there is context around them.
  spotFor(points, size = 24) {
    const box = new THREE.Box3();
    points.forEach((p) => box.expandByPoint(this.point(p)));
    const grow = Math.max(4, (size - Math.max(box.max.x - box.min.x, box.max.z - box.min.z)) / 2);
    const out = [];
    for (const x of [box.min.x - grow, box.max.x + grow])
      for (const z of [box.min.z - grow, box.max.z + grow]) out.push(new THREE.Vector3(x, box.max.y, z));
    return out;
  }

  nudgeZoom(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target).multiplyScalar(factor);
    offset.clampLength(this.controls.minDistance, this.controls.maxDistance);
    this.flight = null;
    this.camera.position.copy(this.controls.target).add(offset);
    this.wake();
  }

  // ---------- throws ----------

  // list: [{ from:[x,y,z] | null, to:[x,y,z], type, delay }]. delay is in seconds of animation.
  setThrows(list) {
    this.throws.forEach((t) => this.dropThrow(t));
    this.throws = list.filter((t) => t.to).map((t) => this.makeThrow(t));
    this.wake();
  }

  makeThrow({ from, to, type, delay = 0 }) {
    const color = new THREE.Color(TYPES[type]?.color ?? "#ffffff");
    const group = new THREE.Group();
    const end = this.point(to, 0.05);
    const item = { group, type, t: -delay, end, color, rest: false };
    if (from) {
      const start = this.point(from, 0.64);
      const reach = start.distanceTo(end);
      const peak = Math.max(3, reach * 0.42);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const k = i / 60;
        const p = start.clone().lerp(end, k);
        p.y += 4 * peak * k * (1 - k);
        pts.push(p);
      }
      item.curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(item.curve, 120, 0.075, 6);
      item.trail = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color }));
      item.trail.geometry.setDrawRange(0, 0);
      item.count = tube.index.count;
      item.nade = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.3, 4, 12), new THREE.MeshLambertMaterial({ color }));
      group.add(item.trail, item.nade);
      item.flight = Math.min(1.7, 0.7 + reach * 0.03);
    } else {
      item.flight = 0;
    }
    item.puffs = this.makeEffect(type, end, color);
    item.puffs.forEach((p) => group.add(p));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(SMOKE_RADIUS - 0.07, SMOKE_RADIUS, 64),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthTest: false, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(end);
    ring.renderOrder = 4;
    item.ring = ring;
    group.add(ring);
    this.fx.add(group);
    if (this.reduced) item.t = item.flight + 1.4;
    return item;
  }

  makeEffect(type, at, color) {
    const count = { smoke: 30, molly: 18, flash: 1, heGrenade: 14 }[type] ?? 20;
    const rand = seeded(7 + count);
    const list = [];
    for (let i = 0; i < count; i++) {
      const glowing = type === "molly" || type === "flash";
      const mat = new THREE.SpriteMaterial({
        map: glowing ? this.glow : this.puff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: type !== "flash",
        blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const s = new THREE.Sprite(mat);
      const a = i * 2.39996;
      const r = Math.sqrt((i + 0.5) / count);
      const u = s.userData;
      if (type === "smoke" || type === "heGrenade") {
        const spread = type === "smoke" ? 1.12 : 0.8;
        u.home = new THREE.Vector3(Math.cos(a) * r * spread, 0.3 + rand() * (1.75 - r * 0.95), Math.sin(a) * r * spread);
        u.size = type === "smoke" ? 1.9 + rand() * 0.8 : 1 + rand() * 0.5;
        const shade = 0.6 + 0.4 * Math.min(1, u.home.y / 1.5);
        mat.color.setRGB(shade * 0.97, shade, shade * 1.01);
        if (type === "heGrenade") mat.color.multiplyScalar(0.5);
      } else if (type === "molly") {
        u.home = new THREE.Vector3(Math.cos(a) * r * 1.2, 0.2, Math.sin(a) * r * 1.2);
        u.size = 0.6 + rand() * 0.6;
        mat.color.set(i % 3 ? "#ff7a2b" : "#ffc04d");
      } else {
        u.home = new THREE.Vector3(0, 0.6, 0);
        u.size = 7;
        mat.color.copy(color);
      }
      u.spin = (rand() - 0.5) * 0.35;
      u.phase = rand() * 6.28;
      mat.rotation = rand() * 6.28;
      s.position.copy(at).add(u.home);
      s.renderOrder = 6;
      list.push(s);
    }
    return list;
  }

  stepThrow(item, dt) {
    if (item.rest) return;
    if (!this.reduced) item.t += dt;
    if (item.nade && item.t < 0) item.nade.visible = false;
    if (item.t < 0) return;
    const { flight, end } = item;
    if (item.curve) {
      const k = Math.min(1, item.t / flight);
      item.trail.geometry.setDrawRange(0, Math.floor((item.count * k) / 18) * 18);
      item.nade.visible = k < 1;
      if (k < 1) {
        item.nade.position.copy(item.curve.getPointAt(k));
        item.nade.rotation.set(item.t * 9, 0, item.t * 6);
      }
    }
    const age = item.t - flight;
    const grow = Math.max(0, Math.min(1, age / (item.type === "smoke" ? 1.1 : 0.45)));
    const open = EASE(grow);
    item.ring.material.opacity = age > 0 ? 0.9 : 0;
    for (const p of item.puffs) {
      const u = p.userData;
      const m = p.material;
      if (age <= 0) {
        m.opacity = 0;
        continue;
      }
      const wob = Math.sin(item.t * 0.7 + u.phase);
      p.position.set(end.x + u.home.x * open, end.y + u.home.y * (0.35 + 0.65 * open) + wob * 0.03, end.z + u.home.z * open);
      if (item.type === "smoke") {
        m.rotation += u.spin * dt;
        p.scale.setScalar(u.size * (0.25 + 0.75 * open) * (1 + wob * 0.025));
        m.opacity = 0.88 * Math.min(1, grow * 1.6);
      } else if (item.type === "molly") {
        const lick = 0.75 + 0.25 * Math.sin(item.t * 9 + u.phase * 3);
        p.scale.set(u.size * open * 0.9, u.size * open * (1 + lick), 1);
        m.opacity = 0.55 * lick;
      } else if (item.type === "flash") {
        const fade = Math.exp(-age * 2.2);
        p.scale.setScalar(u.size * (0.5 + 0.5 * open));
        m.opacity = 0.75 * fade;
      } else {
        const fade = Math.exp(-age * 1.8);
        p.scale.setScalar(u.size * (0.4 + open));
        m.opacity = 0.75 * fade;
      }
    }
    // Plays once, then holds its last frame so the page can go idle.
    if (age > REST[item.type]) item.rest = true;
  }

  dropThrow(item) {
    this.fx.remove(item.group);
    item.group.traverse((o) => {
      if (o.isMesh) o.geometry.dispose();
      o.material?.dispose();
    });
  }

  // ---------- route ----------

  // routes: [{ points, color, seconds, delay, pace }]
  // pace: how many route seconds pass per second of animation. Without it the lap is scaled to fit.
  setRoutes(routes) {
    if (this.route) {
      this.fx.remove(this.route.group);
      this.route.group.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      this.route = null;
    }
    if (routes?.length) {
      const group = new THREE.Group();
      const longest = Math.max(...routes.map((r) => r.seconds), 0.1);
      const runs = routes.map((r) => {
        const pts = r.points.map((p) => this.point(p, 0.22));
        const dense = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const n = Math.max(1, Math.ceil(pts[i].distanceTo(pts[i + 1]) / 0.5));
          for (let j = 0; j < n; j++) dense.push(pts[i].clone().lerp(pts[i + 1], j / n));
        }
        dense.push(pts.at(-1));
        const curve = new THREE.CatmullRomCurve3(dense.length > 1 ? dense : [dense[0], dense[0].clone().addScalar(0.01)], false, "centripetal");
        const mat = () => new THREE.MeshBasicMaterial({ color: r.color, depthTest: false, transparent: true });
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(900, dense.length * 3), 0.13, 8), mat());
        tube.renderOrder = 5;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), mat());
        dot.renderOrder = 7;
        dot.material.color.set("#ffffff");
        group.add(tube, dot);
        const lap = Math.min(6, 1.4 + longest * 0.22);
        const start = r.pace ? (r.delay ?? 0) / r.pace : 0.4;
        const length = r.pace ? r.seconds / r.pace : lap * Math.max(0.05, r.seconds / longest);
        return { curve, tube, dot, start, length: Math.max(0.05, length), count: tube.geometry.index.count };
      });
      this.fx.add(group);
      this.route = { group, runs, t: 0, end: Math.max(...runs.map((r) => r.start + r.length)) };
    }
    this.wake();
  }

  stepRoute(dt) {
    const r = this.route;
    if (r.rest) return;
    r.t += dt;
    const draw = this.reduced ? 1 : Math.min(1, r.t / 0.9);
    for (const run of r.runs) {
      run.tube.geometry.setDrawRange(0, Math.floor((run.count * EASE(draw)) / 24) * 24);
      run.dot.position.copy(run.curve.getPointAt(this.reduced ? 1 : Math.min(1, Math.max(0, (r.t - run.start) / run.length))));
    }
    r.rest = this.reduced || r.t > r.end + 0.6;
  }

  // ---------- labels ----------

  // labels: [{ el, at:[x,y,z], priority }]. Lower-priority labels hide when they would overlap.
  setLabels(labels) {
    this.labels = [...labels].sort((a, b) => b.priority - a.priority);
    this.measured = false;
    this.wake();
  }

  placeLabels() {
    if (!this.measured) {
      // Read every size in one go. Reading them between writes would force a layout per label.
      for (const l of this.labels) {
        const key = `${l.kind}/${l.text}/${this.width < 700}`;
        if (!this.sizes.has(key)) this.sizes.set(key, [l.el.offsetWidth || 60, l.el.offsetHeight || 20]);
        [l.w, l.h] = this.sizes.get(key);
        l.world = this.point(l.at, l.lift ?? 0.5);
      }
      this.measured = true;
    }
    const v = (this.scratch ??= new THREE.Vector3());
    const taken = [];
    for (const l of this.labels) {
      v.copy(l.world).project(this.camera);
      const x = Math.round(((v.x + 1) / 2) * this.width);
      const y = Math.round(((1 - v.y) / 2) * this.height);
      const x0 = x - l.w / 2 - 3;
      const x1 = x + l.w / 2 + 3;
      const y0 = y - l.h / 2 - 2;
      const y1 = y + l.h / 2 + 2;
      const off = v.z > 1 || x1 < 0 || x0 > this.width || y1 < 0 || y0 > this.height;
      const show = !off && (l.always || !taken.some((b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]));
      if (show) taken.push([x0, y0, x1, y1]);
      const move = `translate(${Math.round(x - l.w / 2)}px, ${Math.round(y - l.h / 2)}px)`;
      if (show && l.el.dataset.move !== move) {
        l.el.dataset.move = move;
        l.el.style.transform = move;
      }
      if (l.el.dataset.shown !== String(show)) {
        l.el.dataset.shown = String(show); // an attribute, because React rewrites the class
      }
    }
  }

  // ---------- input ----------

  // Which floor tile is under the pointer. Tests one box per tile, not every triangle.
  hit(e) {
    if (!this.mesh) return null;
    const r = this.rect ?? (this.rect = this.canvas.getBoundingClientRect());
    this.ray ??= new THREE.Raycaster();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    const [ix, iy, iz] = [1 / d.x, 1 / d.y, 1 / d.z];
    const b = this.boxes;
    let best = Infinity;
    let found = -1;
    for (let i = 0; i < b.length; i += 6) {
      const ax = (b[i] - o.x) * ix;
      const bx = (b[i + 3] - o.x) * ix;
      const ay = (b[i + 1] - o.y) * iy;
      const by = (b[i + 4] - o.y) * iy;
      const az = (b[i + 2] - o.z) * iz;
      const bz = (b[i + 5] - o.z) * iz;
      const near = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz));
      const far = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz));
      if (near <= far && near > 0 && near < best) {
        best = near;
        found = i / 6;
      }
    }
    if (found < 0) return null;
    const tile = this.shown[found];
    const spot = [(o.x + d.x * best) / S + this.ox, -(o.z + d.z * best) / S + this.oy, tile.z].map(Math.round);
    return { tile, spot, place: this.geo.places[tile.place] };
  }

  pick(e) {
    const h = this.hit(e);
    this.onPickPlace?.(h?.place?.area ?? null, h?.spot ?? null);
  }

  // ---------- loop ----------

  resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.rect = null;
    const first = !this.width;
    const changed = w !== this.width || h !== this.height;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const p = this.pad;
    this.camera.setViewOffset(w, h, ((p.right - p.left) / 2) * w, ((p.bottom - p.top) / 2) * h, w, h);
    this.camera.updateProjectionMatrix();
    if (this.view && changed) this.fly(this.view.kind, { spot: this.view.spot, instant: first || !this.flight });
    this.draw();
  }

  // Asks for frames. There is only ever one frame pending, however often this is called.
  wake() {
    this.dirty = true;
    if (!this.raf && !this.inTick && this.visible && !this.dead) {
      this.clock = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  tick = () => {
    this.raf = null;
    if (this.dead || !this.visible) return;
    const now = performance.now();
    const gap = now - this.clock;
    this.clock = now;
    this.inTick = true;
    this.dirty = false;
    this.step(Math.min(0.05, gap / 1000));
    this.adapt(gap);
    this.draw();
    this.inTick = false;
    // Nothing moving means no more frames: a still model costs nothing.
    if (this.dirty || this.busy()) {
      this.settled = false;
      this.raf = requestAnimationFrame(this.tick);
    } else this.settle();
  };

  busy() {
    return Boolean(this.flight || this.painting || (!this.reduced && (this.throws.some((t) => !t.rest) || (this.route && !this.route.rest))));
  }

  // Slow graphics chip? Draw fewer pixels while things move, until frames come in on time.
  adapt(gap) {
    if (gap > 1000) return;
    this.slow = (this.slow ?? 0) * 0.85 + (gap > 24 ? 1 : 0) * 0.15;
    if (this.slow > 0.6 && quality > 0) {
      quality -= 1;
      this.slow = 0;
      this.setSharpness(RATIOS[quality]);
    }
  }

  // Once everything is still, draw one sharp frame.
  settle() {
    clearTimeout(this.settleTimer);
    if (this.settled) return;
    this.settleTimer = setTimeout(() => {
      if (this.dead || this.raf) return;
      this.settled = true;
      this.setSharpness(Math.max(1, RATIOS[quality]));
      this.draw();
    }, 200);
  }

  setSharpness(ratio) {
    const want = Math.min(window.devicePixelRatio || 1, ratio);
    if (Math.abs(this.renderer.getPixelRatio() - want) > 0.01) this.renderer.setPixelRatio(want);
  }

  step(dt) {
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / 1.15);
      const k = INOUT(f.t);
      const s = new THREE.Spherical(
        f.from.radius + (f.end.radius - f.from.radius) * k,
        f.from.phi + (f.end.phi - f.from.phi) * k,
        f.from.theta + f.turn * k
      );
      this.controls.target.lerpVectors(f.a, f.b, k);
      this.camera.position.setFromSpherical(s).add(this.controls.target);
      if (f.t >= 1) {
        this.flight = null;
      }
    }
    this.controls.update();
    if (this.painting) this.paint(Math.min(1, dt * 13));
    this.throws.forEach((t) => this.stepThrow(t, dt));
    if (this.route) this.stepRoute(dt);
  }

  draw() {
    if (this.dead || !this.width || !this.geo) return;
    this.camera.lookAt(this.controls.target);
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
  }

  clearModel() {
    this.setThrows([]);
    this.setRoutes(null);
    this.world.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    this.world.clear();
    this.mesh = null;
    this.ghost = null;
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.hoverRaf);
    clearTimeout(this.settleTimer);
    window.removeEventListener("scroll", this.onScroll);
    this.resizeObserver.disconnect();
    this.viewObserver.disconnect();
    this.controls.dispose();
    this.clearModel();
    this.puff.dispose();
    this.glow.dispose();
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

// Corners that can touch the edge of the picture: the outermost ones in 24 directions.
function outerPoints(tiles) {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const ax = Math.cos((i / 24) * Math.PI * 2);
    const ay = Math.sin((i / 24) * Math.PI * 2);
    for (const lift of [0, 0.9]) {
      let best = -Infinity;
      let pick = null;
      for (const t of tiles) {
        const x = ax > 0 ? t.x1 : t.x0;
        const y = ay > 0 ? t.y1 : t.y0;
        const reach = x * ax + y * ay + t.z * lift;
        if (reach > best) {
          best = reach;
          pick = [x, y, t.z];
        }
      }
      out.push(pick);
    }
  }
  return out;
}

function seeded(seed) {
  let s = seed * 16807;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function puffTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const rand = seeded(11);
  for (let i = 0; i < 46; i++) {
    const a = rand() * 6.28;
    const d = rand() * rand() * 38;
    const r = 14 + rand() * 20;
    const x = 64 + Math.cos(a) * d;
    const y = 64 + Math.sin(a) * d;
    const light = 205 + Math.round(50 * rand());
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${light},${light},${light},0.5)`);
    grad.addColorStop(1, `rgba(${light},${light},${light},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
