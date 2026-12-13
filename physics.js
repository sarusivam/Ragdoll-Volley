import { chaosModifier, chaosTuning } from "./phase3.js";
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
  powerBoost: 1.25,
  speedCap: 21,
  normalLift: 10.8,
  scoopLift: 12,
  groundGraceMs: 90,
  serveDelayMs: 850,
  pointDelayMs: 1650,
  winningScore: 10,
  perfectMs: 80,
  steering: 0.19,
  standHeight: 57,
  balanceStrength: 0.095,
  growthScale: 1.2,
  growthDurationMs: 6000,
  speedMultiplier: 1.45,
  effectMs: 4000,
  pickupDelayMs: 2200,
  pickupLifetimeMs: 8000,
  pickupFadeMs: 1200,
  pickupRadius: 22,
};
const pickupTypes = ["growth", "jump", "speed", "power"];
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
    powerBoost: false,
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
  constructor(onSound = () => {}, mode = "local", kits = [], chaosSeed = 0) {
    this.onSound = onSound;
    this.mode = mode;
    this.chaosSeed = chaosSeed;
    this.runMultipliers = [1, 1];
    this.target = mode === "survival" ? 3 : mode === "quick" ? 5 : T.winningScore;
    this.freePlay = mode === "training";
    this.reflective = mode === "endless";
    this.competitive = !this.freePlay && !this.reflective && mode !== "demo" && mode !== "tutorial";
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
          if (this.reflective && this.ball.position.x > 600) {
            this.trainingReturn = true;
            Body.setVelocity(this.ball, { x: 0, y: -14 });
          } else this.point();
        }
        if (other && this.phase === "live") {
          if (other === this.net) {
            this.netHit = { ...this.ball.position, time: this.engine.timing.timestamp };
            this.onSound("net");
          }
          const p = this.players.find(p => p.parts.includes(other));
          if (p) this.touch(p, other);
        }
      }
    });
    this.reset();
  }
  reset() {
    this.presented = false;
    this.stats = { hits: 0, saves: 0, longest: 0, best: null };
    this.sideStats = [{ saves: 0, powered: 0 }, { saves: 0, powered: 0 }];
    this.pickupIndex = 0;
    this.chaosPoint = 0;
    this.score = [0, 0];
    this.server = 0;
    this.round();
  }
  prepareQuickOpening() {
    const opponent = this.players[1];
    for (const part of opponent.parts) Body.translate(part, { x: -171, y: 0 });
    const { x, y } = opponent.limbs[0].position;
    this.serveFeed = { x: x - 27, y: y - 25 };
    Body.setPosition(this.ball, this.serveFeed);
    this.quickOpening = "ready";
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
    if (!this.freePlay && !this.reflective && this.mode !== "tutorial") this.players.push(athlete(world, 1));
    this.players.forEach(p => { p.kit = this.kits[p.i]; });
    this.feedBall(this.server ? 895 : 305);
    this.phase = this.freePlay ? "live" : "serve";
    this.timer = this.freePlay ? 0 : this.mode === "chaos" ? 1850 : this.reflective ? 340 : T.serveDelayMs;
    this.modifier = this.mode === "chaos" ? chaosModifier(this.chaosSeed, this.chaosPoint++) : null;
    this.chaosElapsed = 0;
    this.springUsed = [false, false];
    this.trainingReturn = false;
    this.quickOpening = null;
    this.lastTouch = this.pending = this.hit = this.netHit = this.landing = null;
    this.rally = 0;
    this.rallyReturns = [0, 0];
    this.lastTapAt = [-Infinity, -Infinity];
    this.pickupBurst = null;
    this.pickup = null;
    if (this.mode !== "demo" && this.mode !== "tutorial") this.spawnPickup();
  }
  feedBall(x) {
    this.serveFeed = { x, y: 94 };
    this.ball = Bodies.circle(x, this.serveFeed.y, 22, {
      restitution: T.ballBounce,
      friction: 0.03,
      frictionAir: T.ballDrag,
      density: 0.00042,
    });
    Composite.add(this.engine.world, this.ball);
  }
  spawnPickup() {
    const index = this.pickupIndex++;
    if (this.mode === "training") {
      const x = 370 + Math.random() * 190;
      this.pickup = {
        remainingMs: T.pickupLifetimeMs,
        type: pickupTypes[index % pickupTypes.length],
        x,
        y: 220 + Math.random() * 95,
      };
      return;
    }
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
      type: pickupTypes[index % pickupTypes.length],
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
      player.growthMs = T.growthDurationMs;
    } else if (type === "jump") {
      player.airJump = true;
    } else if (type === "power") {
      player.powerBoost = true;
    } else {
      player.speedMs = T.effectMs;
    }
    this.onSound("pickup");
    this.pickupBurst = { type, side: player.i, start: this.engine.timing.timestamp };
    this.pickup = null;
    this.pickupTimer = T.pickupDelayMs;
  }
  point() {
    if (this.phase !== "live") return;
    if (this.mode === "tutorial") {
      this.phase = "point";
      return;
    }
    if (this.freePlay) {
      Composite.remove(this.engine.world, this.ball);
      this.lastTouch = this.hit = this.netHit = null;
      this.lastTapAt = [-Infinity, -Infinity];
      this.phase = "feed";
      this.timer = 360;
      return;
    }
    if (this.reflective || this.mode === "demo") {
      this.pending = null;
      this.server = this.reflective ? 0 : 1 - this.server;
      this.phase = this.mode === "endless" ? "won" : "point";
      this.timer = this.reflective ? 260 : 580;
      return;
    }
    this.server = this.ball.position.x < 600 ? 1 : 0;
    this.score[this.server]++;
    this.modifier = null;
    if (this.hit?.side === this.server && ["power", "perfect"].includes(this.hit.type)) {
      this.sideStats[this.server].powered++;
    }
    this.onSound("point");
    const loser = this.players[1 - this.server];
    this.landing = { x: this.ball.position.x, y: T.floor, time: this.engine.timing.timestamp };
    loser.charge = 0;
    // Keep the joints attached during the comic tumble.
    for (const part of loser.parts) {
      Body.setVelocity(part, { x: -4 * loser.dir, y: -6 });
      Body.setAngularVelocity(part, -0.18 * loser.dir);
    }
    this.phase = this.score[this.server] >= this.target ? "won" : "point";
    this.timer = this.pointDelay;
  }
  get pointDelay() { return this.mode === "quick" ? 1100 : T.pointDelayMs; }
  contact(p, type, outgoing = this.ball.velocity, point = this.ball.position, spike = false, powerBoosted = false) {
    const time = this.engine.timing.timestamp;
    if ((type === "tap" || type === "save") && time - this.lastTapAt[p.i] <= 85) return;
    this.lastTapAt[p.i] = time;
    const previousTouch = this.lastTouch;
    this.lastTouch = p.i;
    const save = type === "save" && this.competitive && previousTouch === 1 - p.i;
    const { x, y } = this.ball.position;
    this.hit = {
      x, y, time, type: type === "save" && !save ? "tap" : type,
      scoop: type === "save", spike, powerBoosted, side: p.i, facing: p.facing,
      airborne: p.torso.position.y < T.floor - T.standHeight - 26,
      impactX: point.x, impactY: point.y, vx: outgoing.x, vy: outgoing.y,
    };
    this.onSound(this.hit.type);
    if (this.reflective) {
      this.pending = outgoing.x > 0 ? p.i : null;
      return;
    }
    if (!this.competitive) return;
    this.pending = p.i;
    this.stats.hits++;
    if (this.rally >= 4) this.onSound("rally", this.rally);
    if (save) {
      this.stats.saves++;
      this.sideStats[p.i].saves++;
      const gap = Math.max(0, Math.round(T.floor - y - this.ball.circleRadius));
      if (gap < (this.stats.best?.gap ?? Infinity)) this.stats.best = { gap, side: p.i };
    }
  }
  crossing(from, to) {
    if (this.pending === null || !(this.pending ? from >= 600 && to < 600 : from <= 600 && to > 600)) return;
    this.rallyReturns[this.pending]++;
    this.pending = null;
    this.rally++;
    this.stats.longest = Math.max(this.rally, this.stats.longest);
    if (this.competitive && this.rally === 4) this.onSound("rally", this.rally);
  }
  touch(p, part) {
    if (this.boostedThisStep) return;
    const b = this.ball,
      dx = b.position.x - part.position.x,
      dy = b.position.y - part.position.y,
      len = Math.hypot(dx, dy) || 1;
    const point = {
      x: b.position.x - dx / len * b.circleRadius,
      y: b.position.y - dy / len * b.circleRadius,
    };
    if (p.charge > 0) {
      this.boostedThisStep = true;
      const spike = p.torso.position.y < T.netTop + 15 && dy > -19;
      const angle = spike
        ? clamp((dy / len) * 0.62 + p.torso.velocity.y * 0.035, -0.35, 0.55)
        : clamp((dy / len) * 0.75 - 0.46, -1.25, -0.36);
      const vx =
          p.dir * (0.74 + (0.26 * dx * p.dir) / len) +
          p.torso.velocity.x * 0.035,
        n = Math.hypot(vx, angle);
      const speed = T.powerSpeed * (p.powerBoost ? T.powerBoost : 1);
      const outgoing = { x: (speed * vx) / n, y: (speed * angle) / n };
      this.contact(p, T.powerMs - p.charge <= T.perfectMs ? "perfect" : "power", outgoing, point, spike, p.powerBoost);
      p.powerBoost = false;
      p.charge = 0;
      Body.setVelocity(b, outgoing);
      return;
    }
    const scoop = p.dive > 0;
    if (dy < 12 || scoop) {
      const outgoing = {
        x: clamp(
          b.velocity.x * 0.55 +
            p.dir * (scoop ? 4 : 2) +
            part.velocity.x * 0.45,
          -13,
          13,
        ),
        y: Math.min(b.velocity.y, -(scoop ? T.scoopLift : T.normalLift)),
      };
      this.contact(p, scoop ? "save" : "tap", outgoing, point);
      Body.setVelocity(b, outgoing);
    }
  }
  runSpeed(player) {
    return T.move * this.runMultipliers[player.i] * (player.speedMs ? T.speedMultiplier : 1);
  }
  step(input) {
    if (this.phase === "finished") return;
    this.boostedThisStep = false;
    if (this.phase === "feed" && (this.timer -= T.dt) <= 0) {
      this.feedBall(clamp(this.players[0].torso.position.x + 25, 62, 538));
      this.phase = "live";
    }
    const celebrating = this.phase === "point" || this.phase === "won";
    if (celebrating) {
      if ((this.timer -= T.dt) <= 0) {
        if (this.phase === "won") this.phase = "finished";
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
        if ((p.speedMs && p.speedMs <= T.dt) || (p.growthMs && p.growthMs <= T.dt)) this.onSound("expire");
        p.speedMs = Math.max(0, p.speedMs - T.dt);
        p.growthMs = Math.max(0, p.growthMs - T.dt);
        if (p.size !== 1 && !p.growthMs) resizeAthlete(p, 1);
      }
      p.cool = Math.max(0, p.cool - T.dt);
      p.charge = Math.max(0, p.charge - T.dt);
      if (p.dive > 0 && p.dive <= T.dt) p.recoveredAt = this.engine.timing.timestamp;
      p.dive = Math.max(0, p.dive - T.dt);
      const landed = p.parts.some((b) => b.bounds.max.y >= T.floor - 2);
      p.ground = landed ? T.groundGraceMs : Math.max(0, p.ground - T.dt);
      if (landed && !p.wasGrounded && p.jumpedAt !== undefined && v.y >= 0) {
        p.landedAt = this.engine.timing.timestamp;
        p.jumpedAt = undefined;
      }
      p.wasGrounded = landed;
      const repeatJump = a.jumpHeld && landed && v.y >= 0;
      if ((a.jump || repeatJump) && (p.ground > 0 || p.airJump)) {
        if (!p.ground) {
          p.airJump = false;
          p.usedJump = this.engine.timing.timestamp;
          this.onSound("expire");
        }
        p.dive = p.ground = 0;
        p.jumpedAt = this.engine.timing.timestamp;
        const spring = this.phase === "live" && this.modifier === 1 && !this.springUsed[i];
        if (spring) this.springUsed[i] = true;
        for (const part of p.parts)
          Body.setVelocity(part, { x: part.velocity.x, y: -T.jump * (spring ? chaosTuning.spring : 1) });
      }
      if (a.dive && !p.dive) {
        p.dive = T.diveMs;
        p.facing = a.diveDirection || a.move || p.dir;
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
        : a.move * this.runSpeed(p);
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
      if ((this.timer -= T.dt) <= 0) {
        this.phase = "live";
        if (this.quickOpening === "ready") {
          // The opponent opens with a soft shot from the front of their court.
          const opponent = this.players[1];
          const head = opponent.limbs[0];
          const point = { x: head.position.x - 11, y: head.position.y - 10 };
          Body.setPosition(this.ball, { x: point.x - 16, y: point.y - 15 });
          const outgoing = { x: -4.25, y: -5.15 };
          Body.setVelocity(this.ball, outgoing);
          this.contact(opponent, "tap", outgoing, point);
          this.quickOpening = "incoming";
        }
      } else {
        Body.setPosition(this.ball, this.serveFeed);
        Body.setVelocity(this.ball, { x: 0, y: 0 });
      }
    }
    const activeModifier = this.phase === "live" ? this.modifier : null;
    if (this.phase === "live" && this.mode === "chaos") this.chaosElapsed += T.dt;
    const attraction = this.players[this.ball.position.x < 600 ? 0 : 1]?.torso.position;
    const dx = activeModifier === 0 && this.chaosElapsed <= chaosTuning.magnetMs ? attraction.x - this.ball.position.x : 0;
    const pull = dx && Math.abs(dx) < chaosTuning.magnetRange ? clamp(dx * .000002, -.00026, .00026) : 0;
    const gravity = T.ballGravity * (activeModifier === 2 ? chaosTuning.gravity : 1);
    if (this.phase !== "feed") Body.applyForce(this.ball, this.ball.position, {
      x: this.ball.mass * pull,
      y: -this.ball.mass * T.gravity * 0.001 * (1 - gravity),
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
    const from = this.ball.position.x;
    Engine.update(this.engine, T.dt);
    if (this.quickOpening === "incoming" && (this.lastTouch === 0 || this.phase !== "live"))
      this.quickOpening = null;
    if (this.phase === "live") {
      this.crossing(from, this.ball.position.x);
      // A drive sent back into our half by the net cannot earn credit on a later rebound.
      if (this.reflective && this.ball.position.x <= 600 && this.ball.velocity.x <= 0) this.pending = null;
    }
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
    const cap = this.hit?.powerBoosted ? Math.max(T.speedCap, T.powerSpeed * T.powerBoost) : T.speedCap;
    if (s > cap) Body.setSpeed(b, cap);
  }
}
