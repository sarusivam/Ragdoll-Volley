import Matter from "matter-js";
import { T } from "./physics.js";

const { Body } = Matter;
export const pickupTips = [
  ["growth", "Growth", "Grow bigger and reach farther for 6 seconds."],
  ["jump", "Double Jump", "Jump once more while airborne."],
  ["speed", "Speed", "Move faster for 4 seconds."],
  ["power", "Power Boost", "Your next power shot that connects travels 25% faster."],
];
export const lessons = [
  ["Footwork", "D", "Run right to the glowing marker."],
  ["Footwork", "A", "Run left to the next marker."],
  ["Footwork", "W", "Jump through the ring."],
  ["Dive right", "D + S", "Hold D and tap S when the ball reaches the ring."],
  ["Dive left", "A + S", "Hold A and tap S to scoop the ball on your left."],
  ["Power shot", "Space", "The ball will pause above you. Tap Space once to smash it over the net."],
  ["Your turn", "Space", "The ball will slow down. Tap Space when the ring turns green, before the ball touches you."],
  ["Collect Growth", "A + D", "Get under the ball and return it into the jersey sticker."],
];

// Each exercise runs the same player controls and collision solver as a match.
export class Tutorial {
  constructor(game, openWithReturn = false, touch = false) {
    this.game = game;
    this.touch = touch;
    this.index = 0;
    this.opening = openWithReturn ? new FirstReturn(game) : null;
    this.openingHold = 0;
    this.pickupMissed = false;
    if (this.opening) this.state = "ready";
    else this.prepare();
  }
  prepare() {
    const game = this.game;
    if (this.index !== 1) game.round();
    game.phase = "live";
    this.state = "ready";
    this.feedback = "";
    this.slowTick = 0;
    this.elapsed = 0;
    if (this.index >= 7) {
      const x = this.pickupMissed ? 326 : 355;
      Body.setPosition(game.ball, { x, y: 142 });
      game.pickup = { type: "growth", x: x + 23, y: 278, remainingMs: T.pickupLifetimeMs };
      this.state = "falling";
      return;
    }
    this.target = [452, 305, 305, 456, 154, 305, 305][this.index];
    const ball = game.ball;
    Body.setPosition(ball, {x: this.target, y: this.touch && this.index === 2 ? 192 : 76});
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
  stepPickup(input) {
    const g = this.game;
    if (this.state === "retry") {
      if (this.elapsed >= 650) this.prepare();
      return;
    }
    g.step([{ ...input, move: input.move ?? 0 }]);
    if (g.phase === "live") g.updatePickup();
    if (g.pickupBurst) {
      this.state = "done";
    } else if (g.phase === "point" || !g.pickup) {
      this.pickupMissed = true;
      this.state = "retry";
      this.elapsed = 0;
    }
  }
  step(input) {
    if (this.opening) {
      this.opening.step(input);
      if (this.opening.state === "done") this.openingHold += T.dt;
      if (this.openingHold >= 480) {
        this.opening = null;
        this.index = 2;
        this.prepare();
      }
      return;
    }
    if (this.state === "done") return;
    const g = this.game, ball = g.ball, player = g.players[0];
    this.elapsed += T.dt;
    if (this.index === 7) { this.stepPickup(input); return; }
    if (this.state === "success" || this.state === "retry") {
      if (this.state === "retry" && input.power && this.feedback === "Missed the cue")
        this.feedback = "Too late";
      const retryDelay = this.touch ? 760 : 1600;
      if (this.elapsed >= (this.state === "retry" ? retryDelay : 1050)) {
        if (this.state === "success") this.index++;
        if (this.index === lessons.length) this.state = "done";
        else this.prepare();
      } else if (g.phase === "live") g.step([{move: 0}]);
      return;
    }
    const control = {move: 0};
    if (this.index < 2) control.move = input.move;
    else if (this.index === 2) {
      control.jump = input.jump;
      control.jumpHeld = input.jumpHeld;
      if (this.touch) {
        control.move = input.move;
        if (this.state === "ready" && (input.jump || this.elapsed > 1100)) {
          this.state = "falling";
          Body.setStatic(ball, false);
          ball.collisionFilter.mask = 0xffffffff;
        }
      }
    }
    else {
      if (this.state === "ready" && this.elapsed > (this.touch ? 300 : 750)) {
        this.state = "falling";
        Body.setStatic(ball, false);
        ball.collisionFilter.mask = 0xffffffff;
      }
      if (this.state === "falling" && ball.position.y >= this.cue && this.index < 6) {
        this.state = "prompt";
        Body.setStatic(ball, true);
      }
      const dive = this.diveDirection !== 0;
      if (dive && this.touch && this.state === "prompt") control.move = input.move;
      if (dive && this.touch && input.dive && this.state !== "prompt" && this.state !== "attempt") {
        this.state = "retry";
        this.elapsed = 0;
        return;
      }
      if (this.state === "prompt" && (dive ? input.dive : input.power)) {
        if (dive && (input.diveDirection || input.move) !== this.diveDirection) {
          this.state = "retry";
          this.elapsed = 0;
          return;
        }
        control.move = dive ? input.move : 0;
        control.diveDirection = input.diveDirection;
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
      ? g.hit?.scoop && g.hit.facing === this.diveDirection && ball.velocity.y < 0
      : this.index >= 5 ? g.boostedThisStep : [
      x >= this.target - 12, x <= this.target + 12, this.touch ? Boolean(g.hit) && player.torso.position.y < 310 : player.torso.position.y < 260,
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

// A first visit needs only one real return. The full course stays independent.
export class FirstReturn {
  constructor(game) {
    this.game = game;
    this.index = 3;
    this.target = 402;
    this.cue = 384;
    this.feed();
  }
  feed() {
    this.game.round();
    this.game.phase = "live";
    Body.setPosition(this.game.ball, { x: this.target, y: 110 });
    Body.setStatic(this.game.ball, true);
    this.elapsed = 0;
    this.state = "ready";
  }
  step(input) {
    if (this.state === "done") return;
    this.elapsed += T.dt;
    if (this.state === "ready" && this.elapsed > 260) {
      Body.setStatic(this.game.ball, false);
      this.state = "falling";
    }
    this.game.step([{ move: input.move }]);
    if (this.game.hit) this.state = "done";
    else if (this.game.phase === "point") {
      this.missed = true;
      this.feed();
    }
  }
}
