// U SUDEV KRISHNA
import * as THREE from 'three';
import { Environment } from '../world/Environment.js';
import { Robot } from '../robot/Robot.js';
import { Minimap } from '../ui/Minimap.js';
import { AlertSystem } from '../ui/AlertSystem.js';

export class Engine {
  constructor() {
    this.container = document.getElementById('viewport');
    this.canvas = document.getElementById('sim-canvas');

    // Scene (background & fog managed by Environment)
    this.scene = new THREE.Scene();

    // Camera
    const a = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(55, a, 0.1, 150);
    this.camera.position.set(0, 10, -14);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.clock = new THREE.Clock();

    // World
    this.environment = new Environment(this.scene);
    this.robot = new Robot(this.scene, this.environment.getObstacles());

    // Orbit camera state (mouse-controlled 360°)
    this._orbitActive = false;
    this._orbitTheta = Math.PI;   // horizontal angle
    this._orbitPhi = 0.6;         // vertical angle (radians from top)
    this._orbitDist = 12;
    this._orbitTarget = new THREE.Vector3(); // follows robot
    this._setupOrbitControls();

    // Smooth follow fallback
    this._camPos = new THREE.Vector3().copy(this.camera.position);
    this._camLook = new THREE.Vector3();

    // Systems
    this.alertSystem = new AlertSystem();
    this.minimap = new Minimap(this.environment, this.robot);

    this.dashboard = null;

    // FPS counter
    this._frames = 0;
    this._fpsTime = 0;
    this._fpsEl = document.getElementById('sys-fps');

    window.addEventListener('resize', () => this._onResize());
  }

  setDashboard(d) {
    this.dashboard = d;
    this.robot.setDashboard(d);
    this.robot.alertSystem = this.alertSystem;
  }

  _onResize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /* ── Orbit Controls (mouse drag + scroll) ── */
  _setupOrbitControls() {
    let dragging = false, lastX = 0, lastY = 0;

    this.canvas.addEventListener('mousedown', e => {
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      this._orbitActive = true;
    });

    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      this._orbitTheta -= dx * 0.005;
      this._orbitPhi = Math.max(0.2, Math.min(Math.PI / 2.2, this._orbitPhi + dy * 0.005));
    });

    window.addEventListener('mouseup', () => { dragging = false; });

    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this._orbitDist = Math.max(4, Math.min(30, this._orbitDist + e.deltaY * 0.01));
      this._orbitActive = true;
    }, { passive: false });

    // Reset orbit on double-click
    this.canvas.addEventListener('dblclick', () => {
      this._orbitActive = false;
      this._orbitTheta = Math.PI;
      this._orbitPhi = 0.6;
      this._orbitDist = 12;
    });
  }

  _updateCamera(dt) {
    const robotPos = this.robot.getPosition();
    const robotQuat = this.robot.getRotation();

    // Smoothly track the robot as orbit center
    this._orbitTarget.lerp(robotPos, 1 - Math.pow(0.01, dt));

    if (this._orbitActive) {
      // Orbit camera around robot
      const x = this._orbitTarget.x + this._orbitDist * Math.sin(this._orbitPhi) * Math.sin(this._orbitTheta);
      const y = this._orbitTarget.y + this._orbitDist * Math.cos(this._orbitPhi);
      const z = this._orbitTarget.z + this._orbitDist * Math.sin(this._orbitPhi) * Math.cos(this._orbitTheta);

      this._camPos.lerp(new THREE.Vector3(x, y, z), 1 - Math.pow(0.001, dt));
      this._camLook.lerp(this._orbitTarget, 1 - Math.pow(0.001, dt));
    } else {
      // Default: follow behind robot
      const offset = new THREE.Vector3(0, 5, -9);
      offset.applyQuaternion(robotQuat);
      const idealPos = robotPos.clone().add(offset);

      const lookOff = new THREE.Vector3(0, 0.6, 3);
      lookOff.applyQuaternion(robotQuat);
      const idealLook = robotPos.clone().add(lookOff);

      const t = 1 - Math.pow(0.002, dt);
      this._camPos.lerp(idealPos, t);
      this._camLook.lerp(idealLook, t);
    }

    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);

      this.robot.update(dt);
      this._updateCamera(dt);

      this.renderer.render(this.scene, this.camera);

      if (this.robot.cameraSystem) {
        this.robot.cameraSystem.render(this.renderer, this.scene);
      }

      // Minimap
      this.minimap.update();

      // FPS
      this._frames++;
      this._fpsTime += dt;
      if (this._fpsTime >= 1) {
        if (this._fpsEl) this._fpsEl.textContent = this._frames + ' FPS';
        this._frames = 0;
        this._fpsTime = 0;
      }
    };
    loop();
  }
}
