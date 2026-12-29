// James, asleep in his chair
import { gl, Prog, attr, buf, imgtex, bind, json, gz, picture } from './gl.js?v=15';
import { LOOK, SHADE } from './world.js?v=15';
export const ID = 60001;
const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec3 aK; uniform mat4 uVP; uniform vec3 uLo, uUV; uniform vec2 uTile; uniform float uR, uBreath; out vec3 vP; out vec2 vU; out vec3 vK;
void main() { vec3 p = uLo + aP * uR, d = p - vec3(.03, .14, .70); float w = exp(-dot(d * vec3(4.6, 4.2, 4.6), d * vec3(4.6, 4.2, 4.6))) * smoothstep(.44, .58, p.z); p += vec3(.02, -.70, .70) * (uBreath * .0040 * w); vP = p; vU = (uUV.xy + aU * uUV.z) / uTile; vK = aK; gl_Position = uVP * vec4(p, 1.); }`;
const KIND = { pic: 0, tile: 1, flat: 2 };
export class Man {
  programs() { this.p = new Prog(VS, LOOK + SHADE + `in vec3 vP; in vec2 vU; in vec3 vK; uniform sampler2D uMan; uniform int uKind; uniform float uKs; uniform vec3 uLight3; out vec4 o; void main() { vec3 a;
    if (uKind == 0) { a = texture(uMan, vU).rgb * vK.r * uKs; a *= a; } else if (uKind == 1) { vec3 c = texture(uMan, vU).rgb; a = tone(c * c * vK * vK * uKs); a *= a; } else a = vK * vK;
    a *= uLight3 * over(vP); o = vec4(sqrt(a), 1.); }`, 'man'); this.q = new Prog(VS, `in vec2 vU; in vec3 vK; in vec3 vP; uniform int uId; out vec4 o; void main() { o = vec4(float(uId & 255), float(uId >> 8), 0., 255.) / 255.; }`, 'manpick'); return [this.p, this.q]; }
  async load() { const T = await json('man.json'); this.parts = await Promise.all(T.parts.map(async J => { const [b, t] = await Promise.all([gz('m_' + J.name + '.bin'), J.kind === 'flat' ? null : picture('m_' + J.name + '.webp')]); return { J, b, t }; })); this.breath = 0; this.light = [1, 1, 1]; this.full = true;
    for (const q of this.parts) { const J = q.J, B = new Uint8Array(q.b), n = J.n; let o = 0;
      const un = w => { const a = new Uint16Array(n * w), h = o + n * w; for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < n; i++) { const z = B[o + c * n + i] | B[h + c * n + i] << 8; s = s + ((z >>> 1) ^ -(z & 1)) & 65535; a[i * w + c] = s; } } o += n * w * 2; return a; };
      const P = un(3), U = un(2), k = J.k, K = new Uint8Array(n * 4); for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < n; i++) { s = s + B[o + c * n + i] & 255; K[i * 4 + c] = s; } } if (k === 1) for (let i = 0; i < n; i++) K[i * 4 + 1] = K[i * 4 + 2] = K[i * 4]; o += n * k;
      const m = J.f, F = new Uint32Array(m); for (let i = 0, s = 0; i < m; i++) { const z = B[o + i] | B[o + m + i] << 8 | B[o + 2 * m + i] << 16; s += (z >>> 1) ^ -(z & 1); F[i] = s; }
      q.va = gl.createVertexArray(); gl.bindVertexArray(q.va); buf(P); attr(0, 3, gl.UNSIGNED_SHORT, true, 0, 0); buf(U); attr(1, 2, gl.UNSIGNED_SHORT, true, 0, 0); buf(K); attr(2, 3, gl.UNSIGNED_BYTE, true, 4, 0); buf(F, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); q.tx = q.t ? imgtex(q.t, { mips: true, aniso: 8, wrap: J.kind === 'tile' ? gl.REPEAT : gl.CLAMP_TO_EDGE }) : null; q.b = q.t = null; }
    return this; }
  shade(p) { if (this.over) this.over(p); else p.set({ uOverOn: 0, uOver: bind(12, null) }); }
  draw(c, w, pick = false) { const p = (pick ? this.q : this.p).use(); if (!pick) this.shade(p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    for (const q of this.parts) { const J = q.J; p.set({ uVP: c.vp, uLo: J.lo, uR: J.r, uUV: [...J.ul, J.ur], uTile: J.tile || [1, 1], uBreath: this.breath, uMan: bind(5, q.tx || this.parts[0].tx), uKind: KIND[J.kind], uKs: J.ke || J.ks || 1, uExp: c.exp, uLight3: this.light, uId: ID }); gl.bindVertexArray(q.va); gl.drawElements(gl.TRIANGLES, J.f, gl.UNSIGNED_INT, 0); } }
}
