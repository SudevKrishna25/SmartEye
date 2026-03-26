// U SUDEV KRISHNA
import * as THREE from 'three';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = [];
    this.obstacleData = [];
    this.isDark = true; // start in dark mode
    this._buildLights();
    this._buildFloor();
    this._buildWalls();
    this._buildObstacles();
  }

  _buildLights() {
    this.ambient = new THREE.AmbientLight(0xffffff, 0.15);
    this.scene.add(this.ambient);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    this.dirLight.position.set(12, 28, 8);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 0.5;
    this.dirLight.shadow.camera.far = 80;
    const s = 28;
    this.dirLight.shadow.camera.left = -s; this.dirLight.shadow.camera.right = s;
    this.dirLight.shadow.camera.top = s;   this.dirLight.shadow.camera.bottom = -s;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.accent1 = new THREE.PointLight(0x3366ff, 0.6, 35);
    this.accent1.position.set(-12, 4, -12);
    this.scene.add(this.accent1);

    this.accent2 = new THREE.PointLight(0xff7733, 0.3, 25);
    this.accent2.position.set(14, 3, 14);
    this.scene.add(this.accent2);

    this.overhead = new THREE.PointLight(0xaaccff, 0.4, 20);
    this.overhead.position.set(0, 6, 0);
    this.scene.add(this.overhead);

    // Apply initial dark mode
    this.scene.background = new THREE.Color(0x060a10);
    this.scene.fog = new THREE.FogExp2(0x060a10, 0.025);
  }

  /** Switch between dark and light scene modes */
  setLightMode(dark) {
    this.isDark = dark;
    if (dark) {
      this.scene.background = new THREE.Color(0x060a10);
      this.scene.fog = new THREE.FogExp2(0x060a10, 0.025);
      this.ambient.intensity = 0.15;
      this.dirLight.intensity = 0.6;
      this.accent1.intensity = 0.6;
      this.accent2.intensity = 0.3;
      this.overhead.intensity = 0.4;
      if (this.floorMat) this.floorMat.color.setHex(0x151515);
      if (this.wallMat) this.wallMat.color.setHex(0x222222);
      if (this.gridHelper) {
        this.gridHelper.material[0].color.setHex(0x2a2a2a);
        this.gridHelper.material[1].color.setHex(0x181818);
      }
    } else {
      this.scene.background = new THREE.Color(0xd0d8e0);
      this.scene.fog = new THREE.FogExp2(0xd0d8e0, 0.012);
      this.ambient.intensity = 0.8;
      this.dirLight.intensity = 2.0;
      this.accent1.intensity = 0.2;
      this.accent2.intensity = 0.1;
      this.overhead.intensity = 1.0;
      if (this.floorMat) this.floorMat.color.setHex(0x888888);
      if (this.wallMat) this.wallMat.color.setHex(0x999999);
      if (this.gridHelper) {
        this.gridHelper.material[0].color.setHex(0xaaaaaa);
        this.gridHelper.material[1].color.setHex(0x999999);
      }
    }
  }

  _buildFloor() {
    const size = 50;
    this.gridHelper = new THREE.GridHelper(size, 50, 0x2a2a2a, 0x181818);
    this.gridHelper.position.y = 0.01;
    this.scene.add(this.gridHelper);

    const geo = new THREE.PlaneGeometry(size, size);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.85, metalness: 0.15 });
    const floor = new THREE.Mesh(geo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _buildWalls() {
    this.wallMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9, metalness: 0.05 });
    const h = 4, size = 50, t = 0.6, half = size / 2;

    const wall = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.wallMat);
      m.position.set(x, h / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      this.scene.add(m);
      this.obstacles.push(m);
    };

    wall(size, t, 0, -half);  // North
    wall(size, t, 0, half);   // South
    wall(t, size, half, 0);   // East
    wall(t, size, -half, 0);  // West
  }

  _buildObstacles() {
    const crate = new THREE.MeshStandardMaterial({ color: 0x7a4a1e, roughness: 0.75 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x3e3e3e, roughness: 0.35, metalness: 0.7 });
    const red   = new THREE.MeshStandardMaterial({ color: 0x882222, roughness: 0.6, metalness: 0.3 });

    const box = (w, h, d, x, z, m) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.obstacles.push(mesh);
      this.obstacleData.push({ x, z, w, d });
    };

    const cyl = (r, h, x, z, m) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.obstacles.push(mesh);
      this.obstacleData.push({ x, z, w: r * 2, d: r * 2 });
    };

    // ── 4 structural pillars ──
    cyl(0.7, 4, -10, -10, metal);
    cyl(0.7, 4,  10, -10, metal);
    cyl(0.7, 4, -10,  10, metal);
    cyl(0.7, 4,  10,  10, metal);

    // ── 2 additional pillars near center ──
    cyl(0.5, 4, -3, -5, metal);
    cyl(0.5, 4,  4,  6, metal);

    // ── Crate clusters ──
    box(3, 2, 3,   0,  12, crate);
    box(2, 1.5, 2, 1.5, 13, crate);  // stacked near
    box(4, 2.5, 2, 6, -3, crate);
    box(2.5, 3, 4, -7, -1, crate);
    box(4, 1.5, 4, 2, -13, crate);
    box(2, 2, 2, -2, -14, crate);

    // ── Long barriers / walls ──
    box(10, 2, 0.6, -14, 5, metal);
    box(0.6, 2, 10, 16, -6, metal);
    box(8, 2, 0.6, 0, -6, metal);     // center wall
    box(0.6, 2, 6, -5, 6, metal);     // vertical divider

    // ── Red hazard crates ──
    box(2, 2, 2, 12, 12, red);
    box(2, 2, 2, -14, -12, red);
    box(3, 1.5, 3, 18, 0, red);

    // ── Corner barricades ──
    box(5, 1.5, 1, -18, -18, crate);
    box(1, 1.5, 5, -19, -16, crate);
    box(5, 1.5, 1, 18, 18, crate);
    box(1, 1.5, 5, 19, 16, crate);
  }

  getObstacles() { return this.obstacles; }
  getObstacleData() { return this.obstacleData; }
}
