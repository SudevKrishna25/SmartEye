// U SUDEV KRISHNA
export class Dashboard {
  constructor(engine) {
    this.engine = engine; // store engine reference for environment access
    this.el = {
      spd:      document.getElementById('v-spd'),
      dir:      document.getElementById('v-dir'),
      mode:     document.getElementById('v-mode'),
      state:    document.getElementById('v-state'),
      sL:       document.getElementById('s-l'),
      sF:       document.getElementById('s-f'),
      sR:       document.getElementById('s-r'),
      btnMode:  document.getElementById('btn-mode'),
      btnVoice: document.getElementById('btn-voice'),
      btnReset: document.getElementById('btn-reset'),
      btnRec:   document.getElementById('btn-rec'),
      btnSnap:  document.getElementById('btn-snap'),
      btnTorch: document.getElementById('btn-torch'),
      btnTheme: document.getElementById('btn-theme'),
      camDur:   document.getElementById('cam-dur'),
      vtag:     document.getElementById('vtag'),
      log:      document.getElementById('log-box'),
    };
    this.robot = null;
    this._recTimer = null;
    this._recStart = 0;

    // Mode toggle
    this.el.btnMode.addEventListener('click', () => {
      if (!this.robot) return;
      if (this.robot.mode === 'MANUAL') {
        this.robot.setMode('AUTO');
        this.el.btnMode.textContent = 'MANUAL MODE';
        this.el.btnMode.className = 'btn btn-r';
      } else {
        this.robot.setMode('MANUAL');
        this.el.btnMode.textContent = 'AUTO MODE';
        this.el.btnMode.className = 'btn btn-b';
      }
    });

    // Voice
    this.el.btnVoice.addEventListener('click', () => {
      if (!this.robot?.voiceController) return;
      const on = this.robot.voiceController.toggle();
      this.el.btnVoice.textContent = on ? '🛑 Stop Voice' : '🎤 Voice';
      this.el.btnVoice.className = on ? 'btn btn-r' : 'btn';
    });

    // Reset
    this.el.btnReset.addEventListener('click', () => {
      if (this.robot) this.robot.resetPosition();
    });

    // Torch toggle
    this.el.btnTorch.addEventListener('click', () => {
      if (!this.robot) return;
      const on = this.robot.toggleTorch();
      this.el.btnTorch.textContent = on ? '🔦 Torch ON' : '🔦 Torch OFF';
      this.el.btnTorch.className = on ? 'btn btn-b' : 'btn';
    });

    // Light / Dark mode
    this.el.btnTheme.addEventListener('click', () => {
      const env = this.engine.environment;
      const goLight = env.isDark;
      env.setLightMode(!goLight); // pass dark=false for light mode
      this.el.btnTheme.textContent = goLight ? '🌙 Dark Mode' : '☀ Light Mode';
      this.log(goLight ? 'Light mode' : 'Dark mode');
    });

    // Record toggle
    this.el.btnRec.addEventListener('click', () => {
      if (!this.robot?.cameraSystem) return;
      const cam = this.robot.cameraSystem;
      if (!cam.isRecording) {
        cam.startRecording();
        this.el.btnRec.textContent = '⏹ Stop & Save';
        this.el.btnRec.className = 'btn btn-r';
        this._recStart = Date.now();
        this.el.camDur.style.display = 'block';
        this._recTimer = setInterval(() => {
          const elapsed = Math.floor((Date.now() - this._recStart) / 1000);
          const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
          const s = String(elapsed % 60).padStart(2, '0');
          this.el.camDur.textContent = `⏺ ${m}:${s}`;
        }, 500);
        this.log('Recording started', 'info');
      } else {
        cam.stopRecording();
        this.el.btnRec.textContent = '⏺ Start Recording';
        this.el.btnRec.className = 'btn';
        clearInterval(this._recTimer);
        this.el.camDur.style.display = 'none';
        this.el.camDur.textContent = '';
        this.log('Recording saved to Downloads', 'info');
      }
    });

    // Snapshot
    this.el.btnSnap.addEventListener('click', () => {
      const canvas = document.getElementById('cam-canvas');
      if (!canvas) return;
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const ts = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SmartEye_Snapshot_${ts}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        this.log('Snapshot saved', 'info');
      }, 'image/png');
    });
  }

  setRobot(r) { this.robot = r; }

  updateTelemetry(speed, heading, mode, state) {
    this.el.spd.textContent = speed + ' m/s';
    this.el.dir.textContent = heading + '°';
    this.el.mode.textContent = mode;
    this.el.mode.style.color = mode === 'AUTO' ? 'var(--red)' : 'var(--accent)';
    this.el.state.textContent = state;
    const sc = { IDLE: 'var(--dim)', MOVING: 'var(--green)', CRUISE: 'var(--green)', AVOID: 'var(--yellow)', REVERSE: 'var(--red)' };
    this.el.state.style.color = sc[state] || 'var(--green)';
  }

  updateSensors(d) {
    const fmt = v => v >= 9.9 ? '>10m' : v.toFixed(1) + 'm';
    const cls = v => v < 2 ? 'cr' : v < 4 ? 'cy' : 'cg';
    this.el.sL.textContent = fmt(d.left);
    this.el.sF.textContent = fmt(d.front);
    this.el.sR.textContent = fmt(d.right);
    this.el.sL.className = 'sens-v ' + cls(d.left);
    this.el.sF.className = 'sens-v ' + cls(d.front);
    this.el.sR.className = 'sens-v ' + cls(d.right);
  }

  showAlert() { /* handled by AlertSystem */ }
  setVoice(on) { this.el.vtag.classList.toggle('on', on); }

  log(msg, type = 'info') {
    const d = document.createElement('div');
    d.className = `le l${type[0]}`;
    const ts = new Date().toTimeString().substring(0, 8);
    d.innerHTML = `<span class="lt">[${ts}]</span>${msg}`;
    this.el.log.appendChild(d);
    this.el.log.scrollTop = this.el.log.scrollHeight;
    while (this.el.log.children.length > 60) this.el.log.removeChild(this.el.log.firstChild);
  }
}
