// U SUDEV KRISHNA
export class Minimap {
  constructor(environment, robot) {
    this.robot = robot;
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

    if (this.ctx) {
      this.canvas.width = 180;
      this.canvas.height = 180;
    }

    // Get obstacle data for drawing
    this.obstacles = environment.getObstacleData();
    this.arenaSize = 50;

    // Trail
    this.trail = [];
    this.maxTrail = 300;
  }

  _worldToMap(x, z) {
    const half = this.arenaSize / 2;
    const scale = 180 / this.arenaSize;
    return {
      mx: (x + half) * scale,
      my: (z + half) * scale
    };
  }

  update() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const w = 180, h = 180;

    // Clear
    ctx.fillStyle = 'rgba(10, 14, 22, 0.92)';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 0.5;
    const step = w / 10;
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0); ctx.lineTo(i * step, h);
      ctx.moveTo(0, i * step); ctx.lineTo(w, i * step);
      ctx.stroke();
    }

    // Arena border
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    // Obstacles
    for (const ob of this.obstacles) {
      const { mx, my } = this._worldToMap(ob.x, ob.z);
      const scale = 180 / this.arenaSize;
      const ow = ob.w * scale;
      const od = ob.d * scale;
      ctx.fillStyle = 'rgba(100,120,150,0.5)';
      ctx.fillRect(mx - ow / 2, my - od / 2, ow, od);
    }

    // Robot trail
    const pos = this.robot.getPosition();
    this.trail.push({ x: pos.x, z: pos.z });
    if (this.trail.length > this.maxTrail) this.trail.shift();

    if (this.trail.length > 1) {
      ctx.strokeStyle = 'rgba(59,130,246,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const first = this._worldToMap(this.trail[0].x, this.trail[0].z);
      ctx.moveTo(first.mx, first.my);
      for (let i = 1; i < this.trail.length; i++) {
        const p = this._worldToMap(this.trail[i].x, this.trail[i].z);
        ctx.lineTo(p.mx, p.my);
      }
      ctx.stroke();
    }

    // Robot dot
    const { mx: rx, my: ry } = this._worldToMap(pos.x, pos.z);
    ctx.fillStyle = '#3b82f6';
    ctx.shadowColor = '#3b82f6';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();

    // Direction indicator
    const dir = this.robot.getDirection();
    const len = 10;
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    const scale = 180 / this.arenaSize;
    ctx.lineTo(rx + dir.x * len, ry + dir.z * len);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}
