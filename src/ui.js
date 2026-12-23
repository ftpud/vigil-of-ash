import * as T from 'three';
const $ = s => document.querySelector(s); const el = (h, p = document.getElementById('ui')) => { const d = document.createElement('div'); d.innerHTML = h.trim(); const e = d.firstChild; p.append(e); return e; };
export class UI {
  constructor(g) { this.g = g; this.hpL = 1; this.bossL = 1; this.v = new T.Vector3(); this.bars = new Map(); this.soul = 0; }
  bar(e) { let b = this.bars.get(e); if (!b) { b = el('<div class="ebar"><i></i><b></b><span></span></div>', $('#world')); this.bars.set(e, b); } return b; }
  proj(p) { const v = this.v.copy(p).project(this.g.R.camera); return v.z < 1 ? [(v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight] : null; }
  update(dt) {
    const g = this.g, p = g.player; const set = (s, v) => { $(s).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; }; const hp = p.hp / p.maxHp; this.hpL += ((hp < this.hpL ? hp : hp) - this.hpL) * Math.min(1, dt * (hp < this.hpL ? 2.4 : 20)); set('#hp b', hp); set('#hp i', this.hpL); set('#st b', p.st / p.maxSt); $('#hp').style.width = 200 + p.maxHp * 1.5 + 'px'; $('#st').style.width = 160 + p.maxSt * 1.3 + 'px'; $('#estus em').textContent = p.estus; $('#estus').classList.toggle('empty', !p.estus); this.soul += (p.souls - this.soul) * Math.min(1, dt * 6); $('#souls span').textContent = Math.round(this.soul);
    const b = g.boss; const show = g.bossOn && !g.bossDone; $('#boss').classList.toggle('on', !!show); if (show) { const h = b.hp / b.maxHp; this.bossL += (h - this.bossL) * Math.min(1, dt * 2); set('#boss b', h); set('#boss i', Math.max(this.bossL, h)); $('#boss span').textContent = b.barD > 0 ? Math.round(b.barD) : ''; } else this.bossL = 1;
    for (const e of g.enemies) { const on = !e.dead && (e.barT > 0 || g.lock === e) && e.rig.root.visible; const q = on && this.proj(e.target().setY(e.pos.y + e.height + .32 + (e.d.float ?? 0))); if (!q) { if (this.bars.has(e)) this.bars.get(e).style.display = 'none'; continue; } const x = this.bar(e); x.style.display = ''; x.style.transform = `translate(${q[0] - 45}px,${q[1]}px)`; const h = e.hp / e.maxHp; e.hl = (e.hl ?? 1) + (h - (e.hl ?? 1)) * Math.min(1, dt * 3); x.children[1].style.transform = `scaleX(${h})`; x.children[0].style.transform = `scaleX(${Math.max(h, e.hl)})`; x.children[2].textContent = e.barD > 0 ? Math.round(e.barD) : ''; }
    const L = g.lock && !g.lock.dead ? this.proj(g.lock.target()) : null, d = $('#lock'); d.style.display = L ? '' : 'none'; if (L) d.style.transform = `translate(${L[0]}px,${L[1]}px)`;
    const pr = g.prompt; $('#prompt').classList.toggle('on', !!pr); if (pr) $('#prompt').innerHTML = `<kbd>E</kbd> ${pr}`; $('#hud').classList.toggle('off', g.mode === 'title' || g.mode === 'cine' || g.mode === 'win');
  }
  area(t, s = '') { const e = $('#area'); e.innerHTML = `<h2>${t}</h2><p>${s}</p>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  banner(t, c) { const e = $('#banner'); e.className = ''; e.innerHTML = `<h1>${t}</h1>`; void e.offsetWidth; e.className = 'on ' + c; }
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  fade(a, s = .6) { const e = $('#fade'); e.style.transition = `opacity ${s}s`; e.style.opacity = a; }
  menu(html) { const m = $('#menu'); if (!html) { m.classList.remove('on'); return; } m.innerHTML = html; m.classList.add('on'); return m; }
}
