// Keyboard + mouse + gamepad -> actions
export class Input {
  constructor(el) {
    this.k = {}; this.pressed = {}; this.mx = this.my = 0; this.el = el; this.enabled = false; this.pad = { x: 0, y: 0 }; this.mv = { x: 0, y: 0 }; this.prev = {};
    const map = { Space: 'roll', KeyF: 'heavy', KeyQ: 'lock', Tab: 'lock', KeyE: 'use', KeyR: 'estus', Escape: 'pause', KeyJ: 'attack', KeyK: 'heavy', KeyC: 'kick', KeyG: 'god' };
    addEventListener('keydown', e => { if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (e.repeat) return; this.k[e.code] = true; if (map[e.code]) this.press(map[e.code]); });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => { this.k = {}; this.m0 = this.m2 = false; });
    el.addEventListener('mousedown', e => { if (!this.enabled) return; if (document.pointerLockElement !== el) { el.requestPointerLock?.()?.catch?.(() => {}); } if (e.button === 0) this.press(this.k.ShiftLeft && this.k.ControlLeft ? 'heavy' : 'attack'); if (e.button === 1) { e.preventDefault(); this.press('lock'); } if (e.button === 2) this.m2 = true; });
    addEventListener('mouseup', e => { if (e.button === 2) this.m2 = false; }); el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('mousemove', e => { if (document.pointerLockElement === el) { this.mx += e.movementX; this.my += e.movementY; } }); addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 20) this.wheel = Math.sign(e.deltaY); });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.enabled) this.onUnlock?.(); });
  }
  press(a) { this.pressed[a] = performance.now(); }
  take(a, w = 1) { const t = this.pressed[a]; if (t && performance.now() - t < w * 1000) { this.pressed[a] = 0; return true; } return false; }
  flush() { this.pressed = {}; }
  update() {
    const k = this.k; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); this.block = this.m2 || k.KeyL; this.sprint = k.ShiftLeft || k.ShiftRight; this.walk = k.AltLeft || k.CapsLock;
    const g = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (g) { const dz = v => Math.abs(v) < .16 ? 0 : v; const gx = dz(g.axes[0]), gy = -dz(g.axes[1]); if (gx || gy) { x = gx; y = gy; } this.mx += dz(g.axes[2]) * 22; this.my += dz(g.axes[3]) * 15; const b = i => g.buttons[i]?.pressed; const edge = (i, a) => { if (b(i) && !this.prev[i]) this.press(a); this.prev[i] = b(i); }; edge(5, 'attack'); edge(7, 'heavy'); edge(0, 'use'); edge(2, 'estus'); edge(11, 'lock'); edge(9, 'pause'); if (b(4)) this.block = true; if (b(1)) { this.bT = (this.bT ?? 0) + 1 / 60; if (this.bT > .28) this.sprint = true; } else { if (this.bT > 0 && this.bT <= .28) this.press('roll'); this.bT = 0; } }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mv.x = x; this.mv.y = y;
  }
}
