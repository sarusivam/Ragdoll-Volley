import Matter from "matter-js";
import { T } from "./physics.js";

const { Body } = Matter;
export const lessons = [
  ["Footwork", "D", "Run right to the glowing marker."],
  ["Footwork", "A", "Run left to the next marker."],
  ["Footwork", "W", "Jump through the ring."],
  ["Dive right", "D + S", "Hold D and tap S when the ball reaches the ring."],
  ["Dive left", "A + S", "Hold A and tap S to scoop the ball on your left."],
  ["Power shot", "Space", "The ball will pause above you. Tap Space once to smash it over the net."],
  ["Your turn", "Space", "The ball will slow down. Tap Space when the ring turns green, before the ball touches you."],
];

// Each exercise runs the same player controls and collision solver as a match.
export class Tutorial {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.prepare();
  }
  prepare() {
    const game = this.game;
    if (this.index !== 1) game.round();
    game.phase = "live";
    this.state = "ready";
    this.feedback = "";
    this.slowTick = 0;
    this.elapsed = 0;
    this.target = [452, 305, 305, 456, 154, 305, 305][this.index];
    const ball = game.ball;
    Body.setPosition(ball, {x: this.target, y: 76});
    Body.setStatic(ball, true);
    ball.collisionFilter.mask = 0;
  }
  get diveDirection() {
    if (this.index === 3) return 1;
    if (this.index === 4) return -1;
    return 0;
  }
  get cue() {
    return this.diveDirection ? 348 : 248;
  }
  get hitNow() {
    return this.state === "prompt" ||
      (this.index === 6 && this.state === "falling" && this.game.ball.position.y >= 215);
  }
  step(input) {
    if (this.state === "done") return;
    const g = this.game, ball = g.ball, player = g.players[0];
    this.elapsed += T.dt;
    if (this.state === "success" || this.state === "retry") {
      if (this.state === "retry" && input.power && this.feedback === "Missed the cue")
        this.feedback = "Too late";
      if (this.elapsed >= (this.state === "retry" ? 1600 : 1050)) {
        if (this.state === "success") this.index++;
        if (this.index === lessons.length) this.state = "done";
        else this.prepare();
      } else if (g.phase === "live") g.step([{move: 0}]);
      return;
    }
    const control = {move: 0};
    if (this.index < 2) control.move = input.move;
    else if (this.index === 2) control.jump = input.jump;
    else {
      if (this.state === "ready" && this.elapsed > 750) {
        this.state = "falling";
        Body.setStatic(ball, false);
        ball.collisionFilter.mask = 0xffffffff;
      }
      if (this.state === "falling" && ball.position.y >= this.cue && this.index < 6) {
        this.state = "prompt";
        Body.setStatic(ball, true);
      }
      const dive = this.diveDirection !== 0;
      if (this.state === "prompt" && (dive ? input.dive : input.power)) {
        if (dive && input.move !== this.diveDirection) {
          this.state = "retry";
          this.elapsed = 0;
          return;
        }
        control.move = dive ? input.move : 0;
        this.state = "attempt";
        Body.setStatic(ball, false);
        Body.setVelocity(ball, {x: 0, y: dive ? 1 : 5});
        control.dive = dive;
        control.power = !dive;
      }
      if (this.index >= 5 && input.power && this.state !== "attempt" && !this.hitNow) {
        this.feedback = "Too early";
        this.state = "retry";
        this.elapsed = 0;
        return;
      }
      if (this.index === 6 && this.hitNow) {
        // Slow the whole simulation so the cue lasts longer without changing hit physics.
        if (!input.power && ++this.slowTick % 3 !== 0) return;
        control.power = input.power;
        if (input.power) this.state = "attempt";
      }
    }
    g.step([control]);
    const x = player.torso.position.x;
    const passed = this.diveDirection
      ? g.lastTouch === 0 && player.facing === this.diveDirection && player.dive > 0 && ball.velocity.y < 0
      : this.index >= 5 ? g.boostedThisStep : [
      x >= this.target - 12, x <= this.target + 12, player.torso.position.y < 260,
    ][this.index];
    if (passed) {
      this.state = "success";
      this.elapsed = 0;
      g.onSound("pickup");
    } else if (g.phase === "point" || g.lastTouch === 0) {
      if (this.index >= 5) this.feedback = "Missed the cue";
      this.state = "retry";
      this.elapsed = 0;
    }
  }
}
