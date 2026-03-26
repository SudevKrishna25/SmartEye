// U SUDEV KRISHNA
import * as THREE from 'three';

export class CameraSystem {
  constructor(scene, robot) {
    this.scene = scene;
    this.robot = robot;

    // Render target (16:9)
    this.rtW = 400;
    this.rtH = 225;
    this.rt = new THREE.WebGLRenderTarget(this.rtW, this.rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });

    // Standalone POV camera (NOT attached to robot group — we position it manually)
    this.cam = new THREE.PerspectiveCamera(68, this.rtW / this.rtH, 0.1, 80);

    // Display canvas
    this.canvas = document.getElementById('cam-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    if (this.ctx) {
      this.canvas.width = this.rtW;
      this.canvas.height = this.rtH;
    }

    // Pixel buffer
    this._pixels = new Uint8Array(this.rtW * this.rtH * 4);
    this._frame = 0;

    // Recording
    this.isRecording = false;
    this.mediaRecorder = null;
    this.recordedChunks = [];
  }

  render(renderer, scene) {
    if (!this.ctx) return;

    this._frame++;
    if (this._frame % 2 !== 0) return;

    // Position camera at the robot's head position in world space
    const robotPos = this.robot.getPosition();
    const robotDir = this.robot.getDirection(); // normalized forward vector

    // Camera origin: at robot head
    this.cam.position.set(
      robotPos.x + robotDir.x * 1.3,
      robotPos.y + 1.05,
      robotPos.z + robotDir.z * 1.3
    );

    // Look-at point: 10 units ahead of robot at slightly below camera height
    this.cam.lookAt(
      robotPos.x + robotDir.x * 12,
      robotPos.y + 0.6,
      robotPos.z + robotDir.z * 12
    );

    // Render
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    renderer.render(scene, this.cam);
    renderer.setRenderTarget(prev);

    // Read pixels and draw to canvas
    renderer.readRenderTargetPixels(this.rt, 0, 0, this.rtW, this.rtH, this._pixels);
    const imgData = new ImageData(new Uint8ClampedArray(this._pixels.buffer), this.rtW, this.rtH);

    createImageBitmap(imgData).then(bmp => {
      this.ctx.save();
      this.ctx.scale(1, -1);
      this.ctx.drawImage(bmp, 0, -this.rtH);
      this.ctx.restore();
      bmp.close();
    });
  }

  /* ── Recording ── */
  startRecording() {
    if (this.isRecording || !this.canvas) return;
    this.recordedChunks = [];
    const stream = this.canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9' : 'video/webm';
    this.mediaRecorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
    this.mediaRecorder.ondataavailable = e => { if (e.data.size > 0) this.recordedChunks.push(e.data); };
    this.mediaRecorder.onstop = () => this._save();
    this.mediaRecorder.start(1000);
    this.isRecording = true;
  }

  stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) return;
    this.mediaRecorder.stop();
    this.isRecording = false;
  }

  _save() {
    if (!this.recordedChunks.length) return;
    const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const ts = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartEye_Recording_${ts}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    this.recordedChunks = [];
  }
}
