// U SUDEV KRISHNA
import './style.css';
import { Engine } from './core/Engine.js';
import { Dashboard } from './ui/Dashboard.js';

document.querySelector('#app').innerHTML = `
  <!-- LEFT: 3D Viewport -->
  <div id="viewport">
    <canvas id="sim-canvas"></canvas>

    <!-- HUD: Brand -->
    <div class="hud-tl">
      <div class="brand">
        <div class="brand-dot"></div>
        SmartEye<sub>v2.1</sub>
      </div>
    </div>

    <!-- HUD: Alert Stack -->
    <div id="alerts"></div>

    <!-- HUD: Minimap -->
    <div id="minimap-wrap">
      <canvas id="minimap-canvas"></canvas>
      <div class="minimap-label">Top View</div>
    </div>

    <!-- HUD: Orbit hint -->
    <div class="orbit-hint">🖱 Drag to orbit · Scroll to zoom</div>
  </div>

  <!-- RIGHT: Dashboard -->
  <div id="dash">
    <div class="sec">
      <div class="sec-h">Robot Camera</div>
      <div class="cam-box">
        <canvas id="cam-canvas"></canvas>
        <div class="cam-scan"></div>
        <div class="cam-rec">● REC</div>
        <div class="cam-ts" id="cam-ts">--:--:--</div>
        <div class="cam-dur" id="cam-dur"></div>
      </div>
      <div class="brow" style="margin-top:6px;">
        <button class="btn" id="btn-rec">⏺ Start Recording</button>
        <button class="btn" id="btn-snap">📷 Snapshot</button>
      </div>
    </div>

    <div class="sec">
      <div class="sec-h">Telemetry</div>
      <div class="stats">
        <div class="stat"><div class="stat-l">Speed</div><div class="stat-v" id="v-spd">0.0 m/s</div></div>
        <div class="stat"><div class="stat-l">Heading</div><div class="stat-v" id="v-dir">0°</div></div>
        <div class="stat"><div class="stat-l">Mode</div><div class="stat-v" id="v-mode">MANUAL</div></div>
        <div class="stat"><div class="stat-l">Status</div><div class="stat-v" id="v-state" style="color:var(--green)">IDLE</div></div>
      </div>
      <div class="sensors">
        <div class="sens"><div class="stat-l">Left</div><div class="sens-v cg" id="s-l">—</div></div>
        <div class="sens"><div class="stat-l">Front</div><div class="sens-v cg" id="s-f">—</div></div>
        <div class="sens"><div class="stat-l">Right</div><div class="sens-v cg" id="s-r">—</div></div>
      </div>
    </div>

    <div class="sec">
      <div class="sec-h">
        Controls
        <span class="vtag" id="vtag">🎤 Listening…</span>
      </div>
      <div class="brow">
        <button class="btn btn-b" id="btn-mode">AUTO MODE</button>
      </div>
      <div class="brow">
        <button class="btn" id="btn-voice">🎤 Voice</button>
        <button class="btn" id="btn-reset">↺ Reset</button>
      </div>
      <div class="brow">
        <button class="btn btn-b" id="btn-torch">🔦 Torch ON</button>
        <button class="btn" id="btn-theme">☀ Light Mode</button>
      </div>
      <div class="dpad">
        <div class="dk dk-u" id="dk-u">▲</div>
        <div class="dk dk-l" id="dk-l">◀</div>
        <div class="dk dk-r" id="dk-r">▶</div>
        <div class="dk dk-d" id="dk-d">▼</div>
      </div>
    </div>

    <div class="sec" style="flex:1;min-height:0;">
      <div class="sec-h">Event Log</div>
      <div class="log" id="log-box">
        <div class="le"><span class="lt">[SYS]</span>SmartEye online.</div>
      </div>
    </div>

    <div class="sys-bar">
      <span><span class="sys-dot ok"></span>System OK</span>
      <span id="sys-fps">-- FPS</span>
    </div>
  </div>
`;

// Init
const engine = new Engine();
const dashboard = new Dashboard(engine);
engine.setDashboard(dashboard);
engine.start();

// Clock
setInterval(() => {
  const el = document.getElementById('cam-ts');
  if (el) el.textContent = new Date().toTimeString().substring(0, 8);
}, 1000);
