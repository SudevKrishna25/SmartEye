// U SUDEV KRISHNA
export class ManualController {
  constructor(robot) {
    this.robot = robot;
    this.keys = {};

    window.addEventListener('keydown', e => { this.keys[e.key] = true; });
    window.addEventListener('keyup', e => { this.keys[e.key] = false; });

    this._bindDpad('dk-u', 'ArrowUp');
    this._bindDpad('dk-d', 'ArrowDown');
    this._bindDpad('dk-l', 'ArrowLeft');
    this._bindDpad('dk-r', 'ArrowRight');
  }

  _bindDpad(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const on  = () => { this.keys[key] = true;  el.classList.add('on'); };
    const off = () => { this.keys[key] = false; el.classList.remove('on'); };

    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
    el.addEventListener('touchstart', e => { e.preventDefault(); on(); }, { passive: false });
    el.addEventListener('touchend', e => { e.preventDefault(); off(); }, { passive: false });
  }

  getCommand() {
    let forward = 0, turn = 0;
    if (this.keys['w'] || this.keys['ArrowUp'])    forward += 1;
    if (this.keys['s'] || this.keys['ArrowDown'])  forward -= 1;
    if (this.keys['a'] || this.keys['ArrowLeft'])  turn += 1;
    if (this.keys['d'] || this.keys['ArrowRight']) turn -= 1;
    return { forward, turn };
  }
}
