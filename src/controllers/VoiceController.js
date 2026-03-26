// U SUDEV KRISHNA
export class VoiceController {
  constructor(robot) {
    this.robot = robot;
    this.active = false;
    this.dashboard = null;
    this._cmd = null;
    this._timer = 0;
    this.recognition = null;

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      this.recognition = new SR();
      this.recognition.continuous = true;
      this.recognition.interimResults = false;

      this.recognition.onresult = e => {
        const t = e.results[e.results.length - 1][0].transcript.toLowerCase().trim();
        this._parse(t);
      };

      this.recognition.onerror = e => {
        if (this.dashboard) this.dashboard.log(`Voice err: ${e.error}`, 'danger');
      };

      this.recognition.onend = () => {
        if (this.active) this.recognition.start();
      };
    }
  }

  setDashboard(d) { this.dashboard = d; }

  toggle() {
    if (!this.recognition) {
      if (this.dashboard) this.dashboard.log('Speech API not available', 'danger');
      return false;
    }
    this.active = !this.active;
    if (this.active) {
      this.recognition.start();
      if (this.dashboard) { this.dashboard.setVoice(true); this.dashboard.log('Voice ON'); }
    } else {
      this.recognition.stop();
      this._cmd = null;
      if (this.dashboard) { this.dashboard.setVoice(false); this.dashboard.log('Voice OFF'); }
    }
    return this.active;
  }

  _parse(text) {
    if (this.dashboard) this.dashboard.log(`"${text}"`, 'voice');

    let f = 0, t = 0;
    if (text.includes('forward') || text.includes('go')) f = 1;
    else if (text.includes('back') || text.includes('reverse')) f = -1;

    if (text.includes('left')) t = 1;
    else if (text.includes('right')) t = -1;

    if (text.includes('stop')) {
      this.robot.velocity = 0;
      this.robot.angularVelocity = 0;
      this._cmd = null;
      return;
    }

    if (f !== 0 || t !== 0) {
      this._cmd = { forward: f, turn: t };
      this._timer = 1.5; // seconds
    }
  }

  getCommand(dt) {
    if (!this.active || !this._cmd || this._timer <= 0) return null;
    this._timer -= dt;
    if (this._timer <= 0) { this._cmd = null; return null; }
    return this._cmd;
  }
}
