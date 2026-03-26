// U SUDEV KRISHNA
import * as THREE from 'three';
import { SensorSystem } from './SensorSystem.js';
import { CameraSystem } from './CameraSystem.js';
import { AutonomousController } from '../controllers/AutonomousController.js';
import { ManualController } from '../controllers/ManualController.js';
import { VoiceController } from '../controllers/VoiceController.js';

export class Robot {
  constructor(scene, obstacles) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.velocity = 0;
    this.angularVelocity = 0;
    this.maxSpeed = 4.0;
    this.accel = 3.0;
    this.friction = 2.5;
    this.maxAngSpeed = 2.0;
    this.angAccel = 3.5;
    this.angFriction = 3.0;

    this.dashboard = null;
    this.alertSystem = null;
    this.mode = 'MANUAL';
    this._alertCooldown = 0;

    this._buildMesh();

    this.sensorSystem = new SensorSystem(scene, this, obstacles);
    this.cameraSystem = new CameraSystem(scene, this);
    this.autoController = new AutonomousController(this);
    this.manualController = new ManualController(this);
    this.voiceController = new VoiceController(this);

    this.group.position.set(0, 0, 0);
  }

  setDashboard(d) {
    this.dashboard = d;
    d.setRobot(this);
    this.voiceController.setDashboard(d);
  }

  _buildMesh() {
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.7, roughness: 0.25 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 2.2), chassisMat);
    chassis.position.y = 0.5;
    chassis.castShadow = true;
    this.group.add(chassis);

    const topMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, metalness: 0.5, roughness: 0.35 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 1.8), topMat);
    top.position.set(0, 0.73, 0);
    top.castShadow = true;
    this.group.add(top);

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.95 });
    this.wheels = [];
    [[-0.78, 0.28, 0.7], [0.78, 0.28, 0.7], [-0.78, 0.28, -0.7], [0.78, 0.28, -0.7]].forEach(p => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(...p);
      w.castShadow = true;
      this.group.add(w);
      this.wheels.push(w);
    });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), new THREE.MeshStandardMaterial({ color: 0x444444 }));
    head.position.set(0, 0.95, 0.7);
    head.castShadow = true;
    this.group.add(head);

    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.17, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0x050510, emissive: 0x2244ff, emissiveIntensity: 0.6 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.95, 1.0);
    this.group.add(lens);

    // ── Front Torch (SpotLight) ──
    this.torch = new THREE.SpotLight(0xffffff, 8, 30, Math.PI / 5, 0.4, 1);
    this.torch.position.set(0, 1.0, 1.2);
    this.torch.castShadow = true;
    this.torch.shadow.mapSize.set(512, 512);

    // Torch target (where the beam points — ahead on the ground)
    this.torchTarget = new THREE.Object3D();
    this.torchTarget.position.set(0, 0, 10);
    this.group.add(this.torchTarget);
    this.torch.target = this.torchTarget;
    this.group.add(this.torch);

    // Small indicator glow when torch is on
    this.torchGlow = new THREE.PointLight(0xffeecc, 0.4, 2);
    this.torchGlow.position.set(0, 1.0, 1.15);
    this.group.add(this.torchGlow);

    this.torchOn = true;
  }

  getPosition() { return this.group.position; }
  getDirection() {
    const d = new THREE.Vector3(0, 0, 1);
    d.applyQuaternion(this.group.quaternion);
    return d.normalize();
  }
  getRotation() { return this.group.quaternion; }

  toggleTorch() {
    this.torchOn = !this.torchOn;
    this.torch.visible = this.torchOn;
    this.torchGlow.visible = this.torchOn;
    if (this.dashboard) this.dashboard.log(`Torch ${this.torchOn ? 'ON' : 'OFF'}`);
    if (this.alertSystem) this.alertSystem.show('torch', `Torch ${this.torchOn ? 'ON' : 'OFF'}`, 'info', 1500);
    return this.torchOn;
  }

  setMode(m) {
    this.mode = m;
    this.velocity = 0;
    this.angularVelocity = 0;
    if (this.dashboard) this.dashboard.log(`Mode → ${m}`);
    if (this.alertSystem) this.alertSystem.show('mode', `Mode switched to ${m}`, 'info', 2000);
  }

  resetPosition() {
    this.group.position.set(0, 0, 0);
    this.group.rotation.set(0, 0, 0);
    this.velocity = 0;
    this.angularVelocity = 0;
    if (this.dashboard) this.dashboard.log('Position reset');
    if (this.alertSystem) this.alertSystem.show('reset', 'Robot position reset', 'info', 2000);
  }

  update(dt) {
    this.sensorSystem.update();
    const dist = this.sensorSystem.getDistances();

    let cmd = { forward: 0, turn: 0 };
    if (this.mode === 'AUTO') {
      cmd = this.autoController.compute(dist, dt);
    } else {
      const vCmd = this.voiceController.getCommand(dt);
      cmd = vCmd || this.manualController.getCommand();
    }

    if (cmd.forward !== 0) this.velocity += cmd.forward * this.accel * dt;
    if (cmd.turn !== 0) this.angularVelocity += cmd.turn * this.angAccel * dt;

    if (cmd.forward === 0)
      this.velocity -= Math.sign(this.velocity) * Math.min(Math.abs(this.velocity), this.friction * dt);
    if (cmd.turn === 0)
      this.angularVelocity -= Math.sign(this.angularVelocity) * Math.min(Math.abs(this.angularVelocity), this.angFriction * dt);

    this.velocity = THREE.MathUtils.clamp(this.velocity, -this.maxSpeed * 0.4, this.maxSpeed);
    this.angularVelocity = THREE.MathUtils.clamp(this.angularVelocity, -this.maxAngSpeed, this.maxAngSpeed);

    // Smooth collision damping
    if (this.velocity > 0 && dist.front < 1.0) {
      this.velocity *= THREE.MathUtils.clamp((dist.front - 0.4) / 0.6, 0, 1);
    }

    const dir = this.getDirection();
    this.group.position.addScaledVector(dir, this.velocity * dt);
    this.group.rotation.y += this.angularVelocity * dt;

    const wRot = (this.velocity * dt) / 0.28;
    this.wheels.forEach(w => { w.rotation.x -= wRot; });

    // Alerts
    this._alertCooldown -= dt;
    if (this.alertSystem && this._alertCooldown <= 0) {
      if (dist.front < 1.5) {
        this.alertSystem.show('prox', 'PROXIMITY WARNING — Obstacle ahead', 'danger', 2500);
        this._alertCooldown = 3;
      } else if (dist.left < 1.2 || dist.right < 1.2) {
        this.alertSystem.show('side', 'Side clearance low', 'warn', 2000);
        this._alertCooldown = 3;
      }
    }

    // Telemetry
    if (this.dashboard) {
      let heading = THREE.MathUtils.radToDeg(this.group.rotation.y) % 360;
      if (heading < 0) heading += 360;
      const speed = Math.abs(this.velocity);
      const state = speed < 0.1 ? 'IDLE' : (this.mode === 'AUTO' ? this.autoController.state : 'MOVING');
      this.dashboard.updateTelemetry(speed.toFixed(1), heading.toFixed(0), this.mode, state);
    }
  }
}
