// U SUDEV KRISHNA
export class AlertSystem {
  constructor() {
    this.container = document.getElementById('alerts');
    this._active = new Map(); // id → element
    this._timers = new Map(); // id → timeout
  }

  /**
   * Show an alert. If an alert with the same id exists, it is refreshed.
   * @param {string} id    Unique alert key
   * @param {string} msg   Alert message
   * @param {'danger'|'warn'|'info'} type
   * @param {number} duration  Auto-dismiss in ms (0 = manual dismiss)
   */
  show(id, msg, type = 'danger', duration = 3000) {
    // Remove existing with same id
    this.dismiss(id);

    const icons = { danger: '⚠', warn: '⚡', info: 'ℹ' };
    const el = document.createElement('div');
    el.className = `alert-item ${type}`;
    el.innerHTML = `<span class="alert-icon">${icons[type] || '⚠'}</span>${msg}`;

    this.container.appendChild(el);
    this._active.set(id, el);

    if (duration > 0) {
      const timer = setTimeout(() => this.dismiss(id), duration);
      this._timers.set(id, timer);
    }
  }

  dismiss(id) {
    const el = this._active.get(id);
    if (el) {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 400);
      this._active.delete(id);
    }
    const timer = this._timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this._timers.delete(id);
    }
  }

  /** Check if an alert is currently visible */
  has(id) { return this._active.has(id); }
}
