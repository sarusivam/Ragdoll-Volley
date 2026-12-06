import Matter from "matter-js";
const { Engine, Bodies, Body, Constraint, Composite, Query, Events } = Matter;
export const T = {
  dt: 1000 / 120,
  floor: 422,
  netTop: 284,
  gravity: 1.2,
  move: 5.8,
  jump: 15.5,
  dive: 11,
  diveMs: 460,
  ballBounce: 0.87,
  ballDrag: 0.0015,
  ballGravity: 0.55,
  powerMs: 200,
  cooldown: 740,
  powerSpeed: 17,
  speedCap: 21,
  normalLift: 10.8,
  scoopLift: 12,
  groundGraceMs: 90,
  serveDelayMs: 850,
  pointDelayMs: 1650,
  winningScore: 10,
  winScreenMs: 6500,
  steering: 0.19,
  standHeight: 57,
  balanceStrength: 0.095,
  growthScale: 1.2,
  speedMultiplier: 1.45,
  effectMs: 4000,
  pickupDelayMs: 2200,
  pickupLifetimeMs: 8000,
  pickupFadeMs: 1200,
  pickupRadius: 22,
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const poses = [
  [0, -31],
  [-20, -7],
  [21, -12],
  [-13, 35],
  [13, 35],
];
function athlete(world, i) {
  const dir = i ? -1 : 1,
    x = i ? 895 : 305,
    y = T.floor - 56;
  const opt = {
    collisionFilter: { group: Body.nextGroup(true) },
    friction: 0.08,
    frictionAir: 0.022,
    chamfer: { radius: 7 },
  };
  const torso = Bodies.rectangle(x, y, 31, 44, opt);
  const limbs = poses.map(([dx, dy], k) =>
    k === 0
      ? Bodies.circle(x, y + dy, 15, opt)
      : Bodies.rectangle(x + dx * dir, y + dy, 13, k < 3 ? 39 : 38, opt),
  );
  const anchors = [
    [0, -20],
    [-13, -14],
    [13, -14],
    [-9, 18],
    [9, 18],
  ];
  const joints = limbs.map((b, k) =>
    Constraint.create({
      bodyA: torso,
      pointA: { x: anchors[k][0] * dir, y: anchors[k][1] },
      bodyB: b,
      pointB: { x: 0, y: k === 0 ? 10 : -14 },
      length: 3,
      stiffness: 0.79,
      damping: 0.16,
    }),
  );
  Composite.add(world, [torso, ...limbs, ...joints]);
  return {
    i,
    dir,
    torso,
    limbs,
    parts: [torso, ...limbs],
    size: 1,
    growthMs: 0,
    speedMs: 0,
    airJump: false,
    joints,
    dive: 0,
    charge: 0,
    cool: 0,
    ground: 0,
    facing: dir,
  };
}
function resizeAthlete(player, size) {
  const ratio = size / player.size;
  const pivot = { ...player.torso.position };
  for (const part of player.parts) {
    Body.translate(part, {
      x: (part.position.x - pivot.x) * (ratio - 1),
      y: (part.position.y - pivot.y) * (ratio - 1),
    });
    Body.scale(part, ratio, ratio);
  }
  for (const joint of player.joints) {
    for (const anchor of [joint.pointA, joint.pointB]) {
      anchor.x *= ratio;
      anchor.y *= ratio;
    }
    joint.length *= ratio;
  }
  const lift = Math.max(0, ...player.parts.map(part => part.bounds.max.y - T.floor));
  if (lift) for (const part of player.parts) Body.translate(part, { x: 0, y: -lift });
  player.size = size;
}
export class Game {
  constructor(onSound = () => {}, mode = "local", kits = []) {
    this.onSound = onSound;
    this.mode = mode;
    this.kits = kits;
    this.engine = Engine.create({
      positionIterations: 8,
      constraintIterations: 5,
    });
    this.engine.gravity.y = T.gravity;
    const wall = (x, y, w, h) =>
      Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        restitution: 0.8,
        friction: 0,
      });
    this.floor = wall(600, T.floor + 40, 1400, 80);
    this.net = wall(600, (T.netTop + T.floor) / 2, 12, T.floor - T.netTop);
    Composite.add(this.engine.world, [
      this.floor,
      this.net,
      wall(-30, 210, 60, 600),
      wall(1230, 210, 60, 600),

    ]);
    Events.on(this.engine, "collisionStart", (e) => {
      for (const { bodyA, bodyB } of e.pairs) {
        const other =
          bodyA === this.ball ? bodyB : bodyB === this.ball ? bodyA : null;
        if (other === this.floor && this.phase === "live") {
          if (this.mode === "training" && this.ball.position.x > 600) {
            this.trainingReturn = true;
            Body.setVelocity(this.ball, { x: 0, y: -14 });
          } else this.point();
        }
        if (other && this.phase === "live") {
          if (other === this.net) this.onSound("net");
          const p = this.players.find((p) => p.parts.includes(other));
          if (p) {
            const now = this.engine.timing.timestamp;
            if (now - this.lastTapAt[p.i] > 85) {
              this.onSound("tap");
              this.lastTapAt[p.i] = now;
            }
            this.touch(p, other);
          }
        }
      }
    });
    this.reset();
  }
  reset() {
    this.pickupIndex = 0;
    this.score = [0, 0];
    this.server = 0;
    this.round();
  }
  round() {
    const world = this.engine.world;
    for (const obj of [
      ...Composite.allConstraints(world),
      ...Composite.allBodies(world).filter((b) => !b.isStatic || b === this.ball),
    ])
      Composite.remove(world, obj);
    Engine.clear(this.engine);
    this.players = [athlete(world, 0)];
    if (this.mode !== "training" && this.mode !== "tutorial") this.players.push(athlete(world, 1));
    this.players.forEach(p => { p.kit = this.kits[p.i]; });
    this.ball = Bodies.circle(this.server ? 895 : 305, 94, 22, {
      restitution: T.ballBounce,
      friction: 0.03,
      frictionAir: T.ballDrag,
      density: 0.00042,
    });
    Composite.add(world, this.ball);
    this.phase = "serve";
    this.timer = T.serveDelayMs;
    this.trainingReturn = false;
    this.lastTouch = null;
    this.lastTapAt = [-Infinity, -Infinity];
    this.pickupBurst = null;
    this.pickup = null;
    if (this.mode !== "demo" && this.mode !== "tutorial") this.spawnPickup();
  }
  spawnPickup() {
    const index = this.pickupIndex++;
    const margin = T.pickupRadius + 16;
    // Nine in ten pickups float above the net. Low targets remain occasional.
    const high = Math.random() < 0.9;
    const y = high
      ? margin + Math.random() * (T.netTop - 36 - margin)
      : T.netTop - 36 + Math.random() * (T.floor - 72 - (T.netTop - 36));
    // Sample either side of the solid net when the sticker would overlap it.
    const netGap = y + 42 >= T.netTop ? T.pickupRadius + 12 : 0;
    const span = 1200 - 2 * (margin + netGap);
    const offset = Math.random() * span;
    this.pickup = {
      remainingMs: T.pickupLifetimeMs,
      type: ["growth", "jump", "speed"][index % 3],
      x: margin + offset + (offset >= span / 2 ? 2 * netGap : 0),
      y,
    };
  }
  updatePickup() {
    if (!this.pickup) {
      this.pickupTimer -= T.dt;
      if (this.pickupTimer <= 0) this.spawnPickup();
      return;
    }
    this.pickup.remainingMs -= T.dt;
    if (this.pickup.remainingMs <= 0) {
      this.pickup = null;
      this.pickupTimer = T.pickupDelayMs;
      return;
    }
    if (this.lastTouch === null) return;
    const { type, x, y } = this.pickup;
    const pos = this.ball.position;
    if (Math.hypot(pos.x - x, pos.y - y) > this.ball.circleRadius + T.pickupRadius) return;
    const player = this.players[this.lastTouch];
    if (type === "growth") {
      if (!player.growthMs) resizeAthlete(player, T.growthScale);
      player.growthMs = T.effectMs;
    } else if (type === "jump") {
      player.airJump = true;
    } else {
      player.speedMs = T.effectMs;
    }
    this.onSound("pickup");
    this.pickupBurst = { type, x, y, start: this.engine.timing.timestamp,
      drift: this.ball.velocity.x * 0.9 };
    this.pickup = null;
    this.pickupTimer = T.pickupDelayMs;
  }
  point() {
    if (this.phase !== "live") return;
    if (this.mode === "tutorial") {
      this.phase = "point";
      return;
    }
    if (this.mode === "training" || this.mode === "demo") {
      this.server = this.mode === "training" ? 0 : 1 - this.server;
      this.phase = "point";
      this.timer = 580;
      return;
    }
    this.server = this.ball.position.x < 600 ? 1 : 0;
    this.score[this.server]++;
    this.onSound("point");
    const loser = this.players[1 - this.server];
    Composite.remove(this.engine.world, loser.joints);
    loser.charge = 0;
    // Torso, head, arms, then legs. Fan pieces out from the impact pose.
    const burst = [[1, -5], [-2, -11], [-8, -7], [8, -8], [-5, -4], [5, -5]];
    loser.parts.forEach((part, i) => {
      const [x, y] = burst[i];
      Body.setVelocity(part, { x: x * loser.dir, y });
      Body.setAngularVelocity(part, x * loser.dir * 0.045);
    });
    this.phase = this.score[this.server] >= T.winningScore ? "won" : "point";
    this.timer = T.pointDelayMs + (this.phase === "won" ? T.winScreenMs : 0);
  }
  touch(p, part) {
    this.lastTouch = p.i;
    if (this.boostedThisStep) return;
    const b = this.ball,
      dx = b.position.x - part.position.x,
      dy = b.position.y - part.position.y,
      len = Math.hypot(dx, dy) || 1;
    if (p.charge > 0) {
      this.boostedThisStep = true;
      p.charge = 0;
      const spike = p.torso.position.y < T.netTop + 15 && dy > -19;
      const angle = spike
        ? clamp((dy / len) * 0.62 + p.torso.velocity.y * 0.035, -0.35, 0.55)
        : clamp((dy / len) * 0.75 - 0.46, -1.25, -0.36);
      const vx =
          p.dir * (0.74 + (0.26 * dx * p.dir) / len) +
          p.torso.velocity.x * 0.035,
        n = Math.hypot(vx, angle);
      Body.setVelocity(b, {
        x: (T.powerSpeed * vx) / n,
        y: (T.powerSpeed * angle) / n,
      });
      return;
    }
    const scoop = p.dive > 0;
    if (dy < 12 || scoop)
      Body.setVelocity(b, {
        x: clamp(
          b.velocity.x * 0.55 +
            p.dir * (scoop ? 4 : 2) +
            part.velocity.x * 0.45,
          -13,
          13,
        ),
        y: Math.min(b.velocity.y, -(scoop ? T.scoopLift : T.normalLift)),
      });
  }
  step(input) {
    if (this.phase === "finished") return;
    this.boostedThisStep = false;
    const celebrating = this.phase === "point" || this.phase === "won";
    if (celebrating) {
      if ((this.timer -= T.dt) <= 0) {
        if (this.phase === "won" && this.mode === "tournament") this.phase = "finished";
        else if (this.phase === "won") this.reset();
        else this.round();
        return;
      }
    }
    this.players.forEach((p, i) => {
      if (celebrating && i !== this.server) return;
      const a = celebrating ? { move: 0 } : input[i],
        b = p.torso,
        v = b.velocity;
      if (!celebrating) {
        p.speedMs = Math.max(0, p.speedMs - T.dt);
        p.growthMs = Math.max(0, p.growthMs - T.dt);
        if (p.size !== 1 && !p.growthMs) resizeAthlete(p, 1);
      }
      p.cool = Math.max(0, p.cool - T.dt);
      p.charge = Math.max(0, p.charge - T.dt);
      p.dive = Math.max(0, p.dive - T.dt);
      const landed = p.parts.some((b) => b.bounds.max.y >= T.floor - 2);
      p.ground = landed ? T.groundGraceMs : Math.max(0, p.ground - T.dt);
      if (a.jump && (p.ground > 0 || p.airJump)) {
        if (!p.ground) p.airJump = false;
        p.dive = p.ground = 0;
        for (const part of p.parts)
          Body.setVelocity(part, { x: part.velocity.x, y: -T.jump });
      }
      if (a.dive && !p.dive) {
        p.dive = T.diveMs;
        p.facing = a.move || p.dir;
        for (const part of p.parts)
          Body.setVelocity(part, {
            x: p.facing * T.dive,
            y: Math.max(1, part.velocity.y),
          });
      }
      const lean = p.dive ? p.facing * 1.22 : a.move * 0.13 + p.dir * 0.045;
      Body.setAngularVelocity(
        b,
        b.angularVelocity * 0.76 + (lean - b.angle) * T.balanceStrength,
      );
      const target = p.dive
        ? p.facing * T.dive * (0.35 + (0.65 * p.dive) / T.diveMs)
        : a.move * T.move * (p.speedMs ? T.speedMultiplier : 1);
      Body.setVelocity(b, {
        x: v.x + (target - v.x) * T.steering,
        y: b.velocity.y,
      });
      if (!p.dive && b.position.y > T.floor - T.standHeight * p.size) {
        Body.applyForce(b, b.position, {
          x: 0,
          y:
            -b.mass *
            clamp(
              (b.position.y - (T.floor - T.standHeight * p.size)) * 0.0014 +
                b.velocity.y * 0.0011,
              0,
              0.036,
            ),
        });
      }
      p.limbs.forEach((l, k) => {
        const ang =
          b.angle +
          (k === 1
            ? 0.42 * p.dir
            : k === 2
              ? -1.03 * p.dir
              : k === 3
                ? 0.16 * p.dir
                : k === 4
                  ? -0.19 * p.dir
                  : 0);
        Body.setAngularVelocity(
          l,
          l.angularVelocity * 0.84 + (ang - l.angle) * (p.dive ? 0.021 : 0.078),
        );
      });
      if (a.power && p.cool === 0) {
        p.charge = T.powerMs;
        p.cool = T.cooldown;
      }
      if (p.charge && this.phase === "live") {
        const hit = Query.collides(this.ball, p.parts)[0];
        if (hit) this.touch(p, hit.bodyA === this.ball ? hit.bodyB : hit.bodyA);
      }
    });
    if (this.phase === "serve") {
      if ((this.timer -= T.dt) <= 0) this.phase = "live";
      else {
        Body.setPosition(this.ball, { x: this.server ? 895 : 305, y: 94 });
        Body.setVelocity(this.ball, { x: 0, y: 0 });
      }
    }
    Body.applyForce(this.ball, this.ball.position, {
      x: 0,
      y: -this.ball.mass * T.gravity * 0.001 * (1 - T.ballGravity),
    });
    // Continue the sidelines above the finite court walls.
    if (this.ball.position.y < -60) {
      const ball = this.ball;
      const x = clamp(ball.position.x, 22, 1178);
      if (x !== ball.position.x) {
        Body.setPosition(ball, { x, y: ball.position.y });
        Body.setVelocity(ball, {
          x: Math.abs(ball.velocity.x) * (x === 22 ? 1 : -1) * T.ballBounce,
          y: ball.velocity.y,
        });
      }
    }
    // Lift near-net bounces clear of the tape before sending them back.
    if (this.trainingReturn && this.ball.position.y < T.netTop - 26) {
      this.trainingReturn = false;
      Body.setVelocity(this.ball, {
        x: -(this.ball.position.x - 330) / 118,
        y: this.ball.velocity.y,
      });
    }
    Engine.update(this.engine, T.dt);
    if (this.phase === "live" && this.mode !== "demo" && this.mode !== "tutorial") this.updatePickup();
    for (const p of this.players) {
      for (const b of p.parts) {
        const lo = p.i ? 606 : 0,
          hi = p.i ? 1200 : 594;
        const shift =
          Math.max(0, lo - b.bounds.min.x) + Math.min(0, hi - b.bounds.max.x);
        if (shift) {
          Body.translate(b, { x: shift, y: 0 });
          Body.setVelocity(b, { x: 0, y: b.velocity.y });
        }
      }
    }
    const b = this.ball,
      s = b.speed;
    if (s > T.speedCap) Body.setSpeed(b, T.speedCap);
  }
}
