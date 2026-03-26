// U SUDEV KRISHNA
import * as THREE from 'three';

export class SensorSystem {
  constructor(scene, robot, obstacles) {
    this.scene = scene;
    this.robot = robot;
    this.obstacles = obstacles;
    this.maxRange = 10;

    this.distances = { left: this.maxRange, front: this.maxRange, right: this.maxRange };

    // One raycaster per direction
    this._rc = { left: new THREE.Raycaster(), front: new THREE.Raycaster(), right: new THREE.Raycaster() };

    // Sensor beam lines
    this.lines = {};
    ['left', 'front', 'right'].forEach(k => {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const mat = new THREE.LineBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.6 });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.lines[k] = line;
    });

    // Reusable vectors
    this._origin = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._yAxis = new THREE.Vector3(0, 1, 0);
  }

  update() {
    const pos = this.robot.getPosition();
    this._origin.set(pos.x, pos.y + 0.5, pos.z);

    const fwd = this.robot.getDirection();

    const dirs = {
      left:  fwd.clone().applyAxisAngle(this._yAxis, Math.PI / 4),
      front: fwd.clone(),
      right: fwd.clone().applyAxisAngle(this._yAxis, -Math.PI / 4)
    };

    for (const [key, dir] of Object.entries(dirs)) {
      dir.normalize();
      this._rc[key].set(this._origin, dir);

      const hits = this._rc[key].intersectObjects(this.obstacles);
      const dist = (hits.length > 0 && hits[0].distance < this.maxRange) ? hits[0].distance : this.maxRange;
      this.distances[key] = dist;

      // Update visual beam
      const arr = this.lines[key].geometry.attributes.position.array;
      arr[0] = this._origin.x; arr[1] = this._origin.y; arr[2] = this._origin.z;
      const end = this._origin.clone().add(dir.clone().multiplyScalar(dist));
      arr[3] = end.x; arr[4] = end.y; arr[5] = end.z;
      this.lines[key].geometry.attributes.position.needsUpdate = true;

      // Color by proximity
      const color = dist < 2 ? 0xff3333 : dist < 4 ? 0xffcc00 : 0x33ff66;
      this.lines[key].material.color.setHex(color);
    }

    // UI updates
    if (this.robot.dashboard) {
      this.robot.dashboard.updateSensors(this.distances);
      this.robot.dashboard.showAlert(this.distances.front < 1.5 || this.distances.left < 1 || this.distances.right < 1);
    }
  }

  getDistances() { return this.distances; }
}
