import { T } from "./physics.js";

// Both intros and rallies consume this clock. Never carry elapsed time across screens.
export class Clock {
  held = new Set();
  pressed = new Set();
  reset(paused = false) {
    this.paused = paused;
    this.last = null;
    this.balance = 0;
    this.held.clear();
    this.pressed.clear();
  }
  constructor() { this.reset(); }
  advance(time, step) {
    if (this.paused) return;
    this.balance += Math.min(time - (this.last ?? time), 50);
    this.last = time;
    while (this.balance + 1e-8 >= T.dt) {
      this.balance -= T.dt;
      step();
      this.pressed.clear();
    }
  }
}
