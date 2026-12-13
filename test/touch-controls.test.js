import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game, T } from "../physics.js";
import { Clock } from "../flow.js";
import { createTouchControls, touchFrameFits } from "../touch-controls.js";

class Element extends EventTarget {
  dataset = {};
  style = {
    setProperty(name, value) { this[name] = value; },
    removeProperty(name) { delete this[name]; },
  };
  children = [];
  captures = new Set();
  classes = new Set();
  classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name) };
  bounds = { left: 24, top: 12, width: 800, height: 450 };
  append(child) { this.children.push(child); }
  setAttribute() {}
  set innerHTML(markup) {
    this.stick = new Element();
    this.stick.bounds = { width: 100 };
    this.stick.hidden = markup.includes("hidden");
    this.power = new Element();
  }
  querySelector(selector) { return selector === ".touch-stick" ? this.stick : this.power; }
  getBoundingClientRect() { return this.bounds; }
  hasPointerCapture(id) { return this.captures.has(id); }
  setPointerCapture(id) { this.captures.add(id); }
  releasePointerCapture(id) {
    this.captures.delete(id);
    pointer(this, "lostpointercapture", id);
  }
}

function pointer(target, type, pointerId, clientX = 0, clientY = 0, pointerType = "touch") {
  target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
    pointerId, pointerType, clientX, clientY, button: 0,
  }));
}

function setup(local = false) {
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: () => new Element() };
  try {
    const root = new Element();
    const court = new Element();
    const controls = createTouchControls(root, court);
    controls.configure(local, "right");
    controls.show(true, true);
    const [p1, p2] = root.children;
    return { controls, court, p1, p2 };
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
}

const idle = { move: 0, jump: false, jumpHeld: false, dive: false, diveDirection: undefined, power: false };
const input = (controls, state, side = 0) => assert.deepEqual(controls.read(side), { ...idle, ...state });
const pad = (court, x, y, id = 1) => pointer(court, "pointerdown", id, x, y);
const drag = (court, x, y, id = 1) => pointer(court, "pointermove", id, x, y);
const release = (court, id = 1) => pointer(court, "pointerup", id);
const { Body } = Matter;

test("pad starts neutral at the press and the jersey-colored knob tracks held movement", () => {
  const { controls, court, p1, p2 } = setup(true);
  controls.configure(true, "right", [{ shirt: "#fb683b" }, { shirt: "#367bcc" }]);
  assert.equal(p1.style["--stick-shirt"], "#fb683b");
  assert.equal(p2.style["--stick-shirt"], "#367bcc");
  pointer(court, "pointerdown", 5, 29, 100, "mouse");
  assert.equal(p1.stick.hidden, true);
  pad(court, 29, 100);
  assert.equal(p1.stick.style.left, "50px");
  assert.equal(p1.stick.style.top, "88px");
  input(controls, {});
  drag(court, 55, 105);
  assert.ok(parseFloat(p1.stick.style["--stick-x"]) > 0);
  input(controls, { move: 1 });
  drag(court, 29, 100);
  release(court);
  input(controls, {});
  assert.equal(p1.stick.hidden, true);
  assert.equal(p1.stick.style["--stick-x"], undefined);
  pad(court, 350, 180, 2);
  assert.equal(p1.stick.style.left, "326px");
  input(controls, {});
});

test("jump diagonals steer and distinct re-entries respect the vertical and angular reset", () => {
  const { controls, court } = setup();
  pad(court, 150, 150);
  drag(court, 204, 125);
  input(controls, { move: 1 }); // Mostly sideways, even past the vertical threshold.
  drag(court, 174, 126);
  input(controls, { move: 1, jump: true, jumpHeld: true });
  drag(court, 196, 125); // Between the entry and exit angles.
  input(controls, { move: 1, jumpHeld: true });
  drag(court, 150, 133);
  input(controls, { jumpHeld: true });
  drag(court, 150, 137);
  input(controls, {});
  drag(court, 150, 120);
  input(controls, { jump: true, jumpHeld: true });
  drag(court, 211, 120);
  input(controls, { move: 1, jumpHeld: true });
  drag(court, 221, 120);
  input(controls, { move: 1 });
  drag(court, 150, 120);
  release(court);
  input(controls, { jump: true });
});

test("a normal sideways release queues one dive in the direction held at release", () => {
  const { controls, court, p1 } = setup();
  const game = new Game(undefined, "training");
  const player = game.players[0];
  pad(court, 150, 150);
  drag(court, 175, 150);
  input(controls, { move: 1 });
  drag(court, 125, 150);
  release(court);
  assert.equal(p1.stick.hidden, true);
  game.step([controls.read(0)]);
  assert.equal(player.dive, T.diveMs);
  assert.equal(player.facing, -1);
  input(controls, {});
  for (let step = 0; step <= Math.ceil(T.diveMs / T.dt); step++) game.step([idle]);
  pad(court, 150, 150);
  drag(court, 176, 150);
  release(court);
  game.step([controls.read(0)]);
  assert.equal(player.dive, T.diveMs);
  assert.equal(player.facing, 1);
  input(controls, {});
});

test("downward drags do not trigger a dive and a centered release clears earlier steering", () => {
  const { controls, court } = setup();
  pad(court, 150, 150);
  drag(court, 150, 185);
  input(controls, {});
  drag(court, 125, 185);
  input(controls, { move: -1 });
  drag(court, 150, 185);
  release(court);
  input(controls, {});
});

test("holding up jumps on landing and preserves Double Jump", () => {
  const { controls, court } = setup();
  const game = new Game(undefined, "training");
  const player = game.players[0];
  player.airJump = true;
  for (let step = 0; step < 120; step++) game.step([idle]);
  pad(court, 150, 150);
  drag(court, 150, 120);
  game.step([controls.read(0)]);
  assert.ok(player.torso.velocity.y < -9);
  let repeatJumps = 0;
  for (let step = 0; step < 600 && repeatJumps < 2; step++) {
    const before = player.torso.velocity.y;
    const grounded = player.parts.some(part => part.bounds.max.y >= T.floor - 2);
    game.step([controls.read(0)]);
    if (before >= 0 && player.torso.velocity.y < -9) {
      assert.ok(grounded);
      repeatJumps++;
    }
  }
  assert.equal(repeatJumps, 2);
  assert.equal(player.airJump, true);
  release(court);
  input(controls, {});
  for (let step = 0; step < 300; step++) game.step([controls.read(0)]);
  assert.ok(Math.abs(player.torso.velocity.y) < 2);
});

test("a fresh upward entry can still spend Double Jump while airborne", () => {
  const { controls, court } = setup();
  const game = new Game(undefined, "training");
  const player = game.players[0];
  player.airJump = true;
  for (let step = 0; step < 120; step++) game.step([idle]);
  pad(court, 150, 150);
  drag(court, 150, 120);
  game.step([controls.read(0)]);
  for (let step = 0; step < 12; step++) game.step([controls.read(0)]);
  assert.equal(player.airJump, true);
  drag(court, 221, 120);
  drag(court, 150, 120);
  game.step([controls.read(0)]);
  assert.ok(player.torso.velocity.y < -9);
  assert.equal(player.airJump, false);
});

for (const powerFirst of [false, true]) {
  test(`Dive and Power survive quick releases in one tick, ${powerFirst ? "Power" : "Dive"} first`, () => {
    const { controls, court, p1 } = setup();
    const clock = new Clock();
    const touchGame = new Game(), keyboardGame = new Game();
    for (const game of [touchGame, keyboardGame]) {
      game.phase = "live";
      const torso = game.players[0].torso;
      Body.setPosition(game.ball, { x: torso.position.x + 9, y: torso.position.y - 22 });
    }
    const dive = () => {
      pad(court, 150, 150);
      drag(court, 176, 150);
      release(court);
    };
    const power = () => {
      pointer(p1.power, "pointerdown", 2);
      release(p1.power, 2);
    };
    clock.advance(100, () => assert.fail("unexpected tick"));
    (powerFirst ? [power, dive] : [dive, power]).forEach(press => press());
    clock.advance(100 + T.dt, () => {
      const touch = controls.read(0);
      assert.deepEqual(touch, { ...idle, dive: true, diveDirection: 1, power: true });
      touchGame.step([touch, idle]);
      keyboardGame.step([{ ...idle, dive: true, move: 1, power: true }, idle]);
    });
    for (const game of [touchGame, keyboardGame]) {
      assert.equal(game.players[0].dive, T.diveMs);
      assert.equal(game.players[0].cool, T.cooldown);
      assert.equal(game.players[0].charge, 0);
      assert.equal(game.hit.type, "perfect");
    }
    assert.deepEqual(touchGame.ball.velocity, keyboardGame.ball.velocity);
    input(controls, {});
  });
}

test("a missed Power press leaves flight unchanged, and holding or a rejected press never retries", () => {
  const { controls, p1 } = setup();
  const game = new Game(), comparison = new Game();
  for (const match of [game, comparison]) {
    match.phase = "live";
    Body.setPosition(match.ball, { x: 200, y: 85 });
  }
  pointer(p1.power, "pointerdown", 3);
  for (let step = 0; step < 95; step++) {
    const touch = controls.read(0);
    assert.equal(touch.power, step === 0);
    game.step([touch, idle]);
    comparison.step([idle, idle]);
    assert.deepEqual(game.ball.position, comparison.ball.position);
    if (step === 0) {
      assert.equal(game.players[0].charge, T.powerMs);
      release(p1.power, 3);
      pointer(p1.power, "pointerdown", 4);
      game.step([controls.read(0), idle]); // Press during cooldown is consumed.
      comparison.step([idle, idle]);
    }
  }
  assert.equal(game.players[0].cool, 0);
  assert.equal(game.players[0].charge, 0);
  input(controls, {});
});

test("each half owns a pad and a Power pointer, and crossing center keeps ownership", () => {
  const { controls, court, p1, p2 } = setup(true);
  pad(court, 420, 160);
  pad(court, 428, 160, 2);
  pad(court, 650, 150, 7);
  pointer(p1.power, "pointerdown", 3);
  pointer(p2.power, "pointerdown", 4);
  assert.equal(p1.stick.style.left, "350px");
  assert.equal(p2.stick.style.left, "450px");
  drag(court, 452, 189);
  drag(court, 395, 189, 2);
  drag(court, 649, 150, 7);
  assert.deepEqual([...court.captures], [1, 2]);
  input(controls, { move: 1, power: true });
  input(controls, { move: -1, power: true }, 1);
  release(court);
  input(controls, { dive: true, diveDirection: 1 });
  input(controls, { move: -1 }, 1);
  release(court, 2);
  input(controls, { dive: true, diveDirection: -1 }, 1);
});

test("cancel and lost capture clear only the affected control, while pause clears all", () => {
  const { controls, court, p1, p2 } = setup(true);
  pad(court, 150, 150);
  pad(court, 650, 150, 2);
  drag(court, 175, 178);
  drag(court, 625, 125, 2);
  pointer(p1.power, "pointerdown", 3);
  pointer(p2.power, "pointerdown", 4);
  pointer(court, "pointercancel", 1);
  pointer(p2.power, "lostpointercapture", 4);
  input(controls, { power: true });
  input(controls, { move: -1, jump: true, jumpHeld: true }, 1);
  assert.equal(p1.stick.hidden, true);
  assert.equal(p2.stick.hidden, false);
  assert.equal(p1.power.classes.has("held"), true);
  assert.equal(p2.power.classes.has("held"), false);
  controls.show(false, false);
  assert.deepEqual([...court.captures], []);
  assert.deepEqual([...p1.power.captures], []);
  drag(court, 675, 178, 2);
  input(controls, {}, 1);
});

test("fit is based on usable landscape dimensions and reserves more room for local play", () => {
  assert.equal(touchFrameFits(500, 300, false), true);
  assert.equal(touchFrameFits(500, 300, true), false);
  assert.equal(touchFrameFits(640, 330, true), true);
  assert.equal(touchFrameFits(375, 667, false), false);
});
