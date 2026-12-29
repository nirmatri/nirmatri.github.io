// printers. a cubicle, thirty printers, one James
import { start, gl, Prog, V, M, bind, full, clamp, ss, VER } from './gl.js?v=5';
import { World } from './world.js?v=5';
import { View, HOME } from './view.js?v=5';
import { James, ID } from './james.js?v=5';
const Q = new URLSearchParams(location.search), cv = document.querySelector('#printers'), page = document.body, test = Q.has('test');
const W = new World(), S = new View(cv), J = new James(), live = new Map(); let play = null, paper = null, t0 = 0, now = 0, dirty = true, frames = 0;
export const app = { W, S, J, live, Q, test, page, cv, touch: () => { S.rev++; }, get now() { return now; } };
async function boot() {
  if (!start(cv)) { page.className = 'plain'; return; } if (Q.has('s')) S.samples = +Q.get('s'); if (Q.has('k')) S.scale = +Q.get('k');
  const progs = [...W.programs(), ...S.programs(), ...J.programs()]; const extra = await Promise.all([import('./paper.js' + VER).catch(e => { console.log('paper', e); return null; }), import('./play.js' + VER).catch(e => { console.log('play', e); return null; })]); if (extra[0]) { paper = app.paper = new extra[0].Paper(app); progs.push(...paper.programs()); }
  await Promise.all([W.load(() => 0), J.load(() => 0), paper && paper.load()]); for (;;) { if (progs.every(p => p.ready())) break; await new Promise(f => setTimeout(f, 30)); }
  J.over = p => paper ? paper.shadow(p) : p.set({ uOverOn: 0, uOver: bind(12, null) }); if (extra[1]) { play = app.play = new extra[1].Play(app); await play.load(); }
  S.size(); addEventListener('resize', () => S.size()); body(); frame(performance.now()); gl.finish(); page.classList.add('on'); app.ready = true; if (test) await J.later(); else { requestAnimationFrame(frame); setTimeout(() => J.later(), 60); } }
export const HIM = { x: .10, y: .02, turn: -22 };
function body() { J.breath = Math.sin(now * 1.15) + .22 * Math.sin(now * 2.3 + .6); const sw = HIM.turn * Math.PI / 180 + J.curve('sw', J.t) * Math.PI / 180; J.body = M.mul(M.move(HIM.x, HIM.y, 0), M.turn([0, 0, 1], sw)); J.sw = sw; J.pose(J.t, J.breath * (1 - ss(.2, 1.2, J.awake || 0) * .6)); if (!play) J.expr({ blink: 1, jaw: .1, brow: 0, smile: 0, gx: 0, gy: 0 }); }
let seenRev = -1;
export function still() { // the room as it is, kept until something in it changes
  const c = S.cam; gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb.ms); gl.viewport(0, 0, S.w, S.h); gl.depthMask(true); gl.clearColor(1, 1, 1, .6); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const p = W.still(c); if (paper) paper.drawStill(c); { const q = W.use(c); W.clearStill(q); } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.fb.still); gl.blitFramebuffer(0, 0, S.w, S.h, 0, 0, S.w, S.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); seenRev = S.rev; }
export function draw() { if (app.quick) return; const c = S.cam; if (paper) paper.above(); if (seenRev !== S.rev) still(); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb.ms); gl.viewport(0, 0, S.w, S.h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); const p = S.put.use(); p.set({ uStill: bind(0, S.still), uDeep: bind(1, S.deep), uInv: c.inv }); J.shade(p); full(); gl.depthFunc(gl.LEQUAL);
  J.draw(c, W); if (paper) paper.draw(c); W.moving(c, live); if (paper) paper.drawTop(c); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.fb.done); gl.blitFramebuffer(0, 0, S.w, S.h, 0, 0, S.w, S.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, S.W, S.H); S.show.use().set({ uDone: bind(0, S.done), uK: [S.w / S.W, S.h / S.H], uL: [(S.w - .5) / S.W, (S.h - .5) / S.H] }); full(); frames++; }
const pace = [{ s: 0, n: 0 }, { s: 0, n: 0 }]; let skip = 0;
function frame(t) { const raw = t - t0, dt = Math.min(.05, Math.max(0, raw / 1000)); t0 = t; const mv = S.moves; tick(dt); // a slower computer gets fewer points
  if (raw < 250 && !document.hidden && mv === S.moves && ++skip > 30) { const p = pace[mv ? 1 : 0]; p.s += raw; if (++p.n === (mv ? 14 : 60)) { const a = p.s / p.n; p.s = p.n = 0; app.ms = a; if (mv) { if (a > 21 && S.low > .5) S.low = Math.max(.5, S.low * (a > 30 ? .62 : .8)); } else if (a > 25 && (S.scale || 1) > .56) { S.scale = Math.max(.55, (S.scale || 1) * (a > 40 ? .7 : .84)); S.size(); } } }
  if (!test) requestAnimationFrame(frame); }
export function tick(dt) { now += dt; S.step(dt); if (play) play.step(dt); body(); if (J.J.podends) J.wire(dt); if (paper) paper.step(dt); draw(); }
app.tick = tick; app.draw = draw; app.M = M; app.V = V; window.printers = app; boot().catch(e => { console.error(e); if (!test) page.className = 'plain'; else window.failed = String(e && e.stack || e); });
