import * as T from 'three';
import { groundH, terrainH, platformH, collide } from './world.js';
import { clamp, damp, segSeg } from './util.js';
import { clips } from './anim.js';
export class Entity {
  constructor(game, rig, o) { this.g = game; this.rig = rig; this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.kb = new T.Vector3(); this.yaw = 0; this.radius = o.radius; this.height = o.height; this.grounded = true; this.flashT = 0; this.dead = false; this.a = new T.Vector3(); this.b = new T.Vector3(); game.R.scene.add(rig.root); }
  forward(o = new T.Vector3()) { return o.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  // world-space planar velocity in; handles walls, slopes, ledges and gravity
  move(vx, vz, dt, o = {}) {
    vx += this.kb.x; vz += this.kb.z; const f = Math.exp(-7 * dt); this.kb.multiplyScalar(f);
    const L = Math.hypot(vx, vz) * dt, n = Math.max(1, Math.ceil(L / .2)); const x0 = this.pos.x, z0 = this.pos.z;
    for (let i = 0; i < n; i++) { const p = { x: this.pos.x + vx * dt / n, z: this.pos.z + vz * dt / n }; collide(p, this.radius, this.pos.y); const h = groundH(p.x, p.z), d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); if (this.grounded && h - this.pos.y > Math.max(.45, 0) + d * 1.3 || (!this.grounded && h > this.pos.y + .5)) { // too steep: try sliding along each axis
        const hx = groundH(p.x, this.pos.z), hz = groundH(this.pos.x, p.z); if (hx - this.pos.y < .4) this.pos.x = p.x; else if (hz - this.pos.y < .4) this.pos.z = p.z; continue; }
      if (o.noFall && h < this.pos.y - 1.2) continue; this.pos.x = p.x; this.pos.z = p.z; }
    const h = groundH(this.pos.x, this.pos.z); const e = .5, sl = Math.max(Math.abs(terrainH(this.pos.x + e, this.pos.z) - terrainH(this.pos.x - e, this.pos.z)), Math.abs(terrainH(this.pos.x, this.pos.z + e) - terrainH(this.pos.x, this.pos.z - e))); const steep = sl > 1.55 && platformH(this.pos.x, this.pos.z) < h - .05;
    if (this.grounded) { if (h < this.pos.y - .55 || steep) { this.grounded = false; this.vel.set(vx * .8, 0, vz * .8); } else this.pos.y = h > this.pos.y ? damp(this.pos.y, h, 30, dt) : damp(this.pos.y, h, 22, dt); }
    else { this.vel.y -= 21 * dt; this.pos.y += this.vel.y * dt; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; const h2 = groundH(this.pos.x, this.pos.z); if (this.pos.y <= h2) { this.pos.y = h2; if (steep) { const gx = terrainH(this.pos.x + e, this.pos.z) - terrainH(this.pos.x - e, this.pos.z), gz = terrainH(this.pos.x, this.pos.z + e) - terrainH(this.pos.x, this.pos.z - e); const l = Math.hypot(gx, gz) || 1; this.vel.x = damp(this.vel.x, -gx / l * 9, 6, dt); this.vel.z = damp(this.vel.z, -gz / l * 9, 6, dt); this.vel.y = Math.max(this.vel.y, -9); } else { this.grounded = true; this.onLand?.(-this.vel.y); this.vel.y = 0; } } }
    this.moved = Math.hypot(this.pos.x - x0, this.pos.z - z0) / Math.max(dt, 1e-4);
  }
  capsule(r = 0) { this.a.set(this.pos.x, this.pos.y + this.radius, this.pos.z); this.b.set(this.pos.x, this.pos.y + this.height - this.radius, this.pos.z); return this.radius + r; }
  hitBySeg(p, q, r) { const R = this.capsule(r); return segSeg(p, q, this.a, this.b) < R; }
  place(x, z, yaw) { this.pos.set(x, groundH(x, z), z); this.yaw = yaw ?? this.yaw; this.grounded = true; this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); this.sync(0); }
  // four-way locomotion blend from actual velocity in facing space
  locomote(c, vf, vs, dt) {
    const H = this.rig.hipH, nat = n => { const k = clips[n]; return Math.max(Math.abs(k.move[0]), Math.abs(k.move[1])) * H / k.dur; }; const sp = Math.hypot(vf, vs); this.lsp = damp(this.lsp ?? 0, sp, 12, dt); this.lf = damp(this.lf ?? 0, sp > .1 ? vf / sp : 0, 10, dt); this.ls = damp(this.ls ?? 0, sp > .1 ? vs / sp : 0, 10, dt); const s = this.lsp, W = nat(c.walk), RN = nat(c.run), SP = c.sprint ? nat(c.sprint) : 99; const E = [];
    const wi = clamp(1 - s / (W * .75), 0, 1), wr = clamp((s - W) / (RN - W), 0, 1), ws = c.sprint ? clamp((s - RN) / (SP - RN), 0, 1) : 0, ww = 1 - wr; const a = Math.abs(this.lf), b = Math.abs(this.ls), t = a + b || 1; const mv = 1 - wi;
    if (wi > 0) E.push({ c: c.idle, w: wi, free: true }); if (mv > 0) { const F = a / t || (b ? 0 : 1), S = b / t; const fw = this.lf >= -.05; const add = (n, w) => w > .01 && E.push({ c: n, w: w * mv }); add(fw ? c.walk : (c.back ?? c.walk), F * ww); add(fw ? c.run : (c.runBack ?? c.back ?? c.run), F * wr * (1 - ws)); if (ws) add(c.sprint, F * ws); if (c.left) { add(this.ls > 0 ? c.left : c.right, S * ww); add(this.ls > 0 ? (c.runLeft ?? c.left) : (c.runRight ?? c.right), S * wr); } else add(c.walk, S); }
    let ns = 0, nw = 0; for (const e of E) if (!e.free) { ns += nat(e.c) * e.w; nw += e.w; } this.rig.setLoco(E, nw ? clamp(s / (ns / nw), .5, 1.7) : 1);
  }
  sync(dt) { this.rig.root.position.copy(this.pos); this.rig.root.rotation.y = this.yaw; this.flashT = Math.max(0, this.flashT - dt * 5); const u = this.rig.u; u.flash.value = this.flashT; u.time.value += dt; }
}
