import * as T from 'three';
export const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const turn = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = new Uint8Array(512); { const r = rng(1337), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
export function noise(x, y) { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const h = (i, j) => P[P[(X + i) & 255] + ((Y + j) & 255)] / 255; return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v) * 2 - 1; }
export function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; }
export const ridge = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x, y))); x = x * 2.1 + 5.2; y = y * 2.1 + 1.3; a *= .5; } return s; };
// closest distance between segment ab and segment cd
const u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3();
export function segSeg(a, b, c, d) { u.subVectors(b, a); v.subVectors(d, c); w.subVectors(a, c); const A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), den = A * C - B * B; let s = den > 1e-6 ? clamp((B * E - C * D) / den, 0, 1) : 0, t = C > 1e-6 ? clamp((B * s + E) / C, 0, 1) : 0; s = A > 1e-6 ? clamp((B * t - D) / A, 0, 1) : 0; return Math.hypot(a.x + u.x * s - c.x - v.x * t, a.y + u.y * s - c.y - v.y * t, a.z + u.z * s - c.z - v.z * t); }
