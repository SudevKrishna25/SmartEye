// U SUDEV KRISHNA
export class AutonomousController {
  constructor(robot) {
    this.robot = robot;
    this.state = 'CRUISE';    // CRUISE | AVOID | REVERSE
    this.turnDir = 1;
    this.reverseTimer = 0;
    this.steerBias = 0;       // smooth steering accumulator
  }

  compute(dist, dt) {
    let forward = 0;
    let turn = 0;

    const DANGER = 2.0;
    const WARN = 4.5;

    switch (this.state) {
      case 'CRUISE':
        forward = 1;
        // Gentle wall-following: steer away from nearby sides
        if (dist.left < 3) turn -= 0.3;
        if (dist.right < 3) turn += 0.3;

        if (dist.front < WARN) {
          this.state = 'AVOID';
          this.turnDir = dist.left >= dist.right ? 1 : -1;
        }
        break;

      case 'AVOID':
        if (dist.front < DANGER) {
          // Too close — go to reverse
          this.state = 'REVERSE';
          this.reverseTimer = 0.6; // reverse for 0.6s
          break;
        }
        forward = 0.4;
        turn = this.turnDir * 1.0;

        if (dist.front > WARN + 1) {
          this.state = 'CRUISE';
        }
        break;

      case 'REVERSE':
        forward = -0.6;
        turn = this.turnDir * 0.8;
        this.reverseTimer -= dt;
        if (this.reverseTimer <= 0) {
          this.state = 'AVOID';
        }
        break;
    }

    return { forward, turn };
  }
}
