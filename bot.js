import { T } from "./physics.js";
import { maxQuickLevel } from "./quick-difficulty.js";

const levels = {
  easy: { reaction: 180, lead: 7, margin: 24, error: 32, power: 0.12 },
  normal: { reaction: 105, lead: 9, margin: 16, error: 20, power: 0.66 },
  elite: { reaction: 25, lead: 15, margin: 5, error: 2, power: 1 },
  hard: { reaction: 50, lead: 13, margin: 9, error: 7, power: 0.94 },
};

const pickupTier = { easy: 0, normal: 1, hard: 2, elite: 3 };

const quickSkills = Array.from({ length: maxQuickLevel + 1 }, (_, level) => ({
  reaction: 250 - 28 * level, lead: 4 + 1.7 * level,
  margin: 34 - 4 * level, error: 43 - 5.5 * level, power: .025 + .095 * level,
  jumpsAfter: Math.max(0, 4 - level), spikesAfter: Math.max(0, 6 - level),
}));

export function botController(side, difficulty, { quick, coach, international } = {}) {
  if (difficulty === "elite" && international !== undefined) return internationalBot(side, international, coach);
  const baseSkill = levels[difficulty];
  let skill = baseSkill;
  let wait = 0, move = 0;
  const readsDrives = difficulty === "hard" || difficulty === "elite";
  const base = side ? 846 : 354;
  let readyX = base, driveTarget = null;
  return game => {
    const adaptive = game.mode === "quick" && quick;
    if (game.phase !== "live") {
      if (game.phase === "serve") {
        if (adaptive) skill = quickSkills[quick.level];
        else if (coach && skill.offset !== coach.level) {
          const offset = coach.level;
          skill = {
            offset,
            reaction: Math.max(24, baseSkill.reaction - offset * (difficulty === "easy" ? 24 : 12)),
            lead: baseSkill.lead + offset * 1.2,
            margin: baseSkill.margin - offset * 2,
            error: Math.max(1, baseSkill.error - offset * 3),
            power: Math.max(.02, Math.min(1, baseSkill.power + offset * .10)),
          };
        }
      }
      if (readsDrives && driveTarget !== null && (game.phase === "point" || game.phase === "won")) {
        // Remember the exposed lane for the rest of this match.
        if (game.server !== side && game.lastTouch !== side)
          readyX += (driveTarget - readyX) * (difficulty === "elite" ? 0.65 : 0.45);
      }
      driveTarget = null;
      wait = 0;
      return { move: readsDrives && game.phase === "serve" && game.server !== side && Math.abs(game.players[side].torso.position.x - readyX) > 12 ? Math.sign(readyX - game.players[side].torso.position.x) : 0 };
    }
    wait -= T.dt;
    if (wait > 0) return { move };
    wait = skill.reaction;
    const player = game.players[side], ball = game.ball;
    const { x, y } = ball.position;
    const torso = player.torso.position;
    const tier = adaptive ? Math.min(3, Math.floor(quick.level / 2)) : pickupTier[difficulty];
    const reach = tier > 0 ? player.size : 1;
    const brake = player.speedMs && tier > 0 ? player.torso.velocity.x * (tier + 1) : 0;
    const towardsUs = ball.velocity.x * -player.dir > 5;
    if (game.lastTouch === side) driveTarget = null;
    if (readsDrives && game.lastTouch !== side && towardsUs && y > T.netTop - 105 &&
        ball.velocity.y > -2 && (x - 600) * -player.dir > -210) {
      // Read the incoming arc at shoulder height instead of chasing the ball's current x.
      const gravity = T.gravity * T.ballGravity * (1000 / 60) ** 2 / 1000;
      const timeToHeight = height => Math.max(0,
        (Math.sqrt(ball.velocity.y ** 2 + 2 * gravity * Math.max(0, height - y)) - ball.velocity.y) / gravity);
      const toShoulder = timeToHeight(T.floor - 78);
      const toSand = timeToHeight(T.floor - 22);
      const wallFold = value => 1178 - Math.abs(((value - 22 + 2312) % 2312) - 1156);
      const intercept = wallFold(x + ball.velocity.x * toShoulder);
      const low = side ? 637 : 36, high = side ? 1164 : 563;
      driveTarget = Math.max(low, Math.min(high, intercept));
      const arrival = (torso.x - x) / ball.velocity.x;
      const heightAtPlayer = y + ball.velocity.y * arrival + gravity * arrival ** 2 / 2;
      if (arrival > 0 && arrival < 32 && heightAtPlayer >= torso.y - 64 && heightAtPlayer < T.floor - 20) {
        move = 0;
        return { move, power: arrival < 5 + (skill.offset ?? 0) && !player.cool };
      }
      const remaining = driveTarget - torso.x - brake;
      move = Math.abs(remaining) > 9 ? Math.sign(remaining) : 0;
      const dx = Math.abs(x - torso.x), dy = torso.y - y;
      const dive = !player.dive && toSand < 19 && Math.abs(remaining) > 37 &&
        Math.abs(remaining) < T.dive * toSand + 45;
      return { move, dive, power: !player.cool && dx < 65 * reach + (skill.offset ?? 0) * 5 && dy > -32 && dy < 77 };
    }
    const predicted = x + ball.velocity.x * skill.lead;
    const incoming = side ? predicted > 565 : predicted < 635;
    const aim = incoming ? predicted + player.dir * -10 +
      skill.error * Math.sin(game.engine.timing.timestamp / 390) : readyX;
    const target = Math.max(side ? 638 : 36, Math.min(side ? 1164 : 562, aim));
    const remaining = target - torso.x - brake;
    move = Math.abs(remaining) > skill.margin ? Math.sign(remaining) : 0;
    const dx = Math.abs(x - torso.x), dy = torso.y - y;
    const firstJump = (adaptive ? game.rally >= skill.jumpsAfter : difficulty !== "easy" || game.rally >= 2) && incoming && dx < 100 * reach && dy > 112 && dy < 193 * reach && ball.velocity.y > 1;
    const airborneBoost = player.airJump && !player.ground;
    const extraJump = tier > 0 && airborneBoost && player.torso.velocity.y >= 0 && incoming &&
      dx < (42 + tier * 14) * reach && dy > 58 && dy < (115 + tier * 18) * reach;
    const jump = airborneBoost ? extraJump : firstJump;
    const dive = incoming && dx > 62 && dx < 157 && dy < 45 && ball.velocity.y > 1;
    const ordinaryPower = (adaptive ? game.rally >= skill.spikesAfter : difficulty !== "easy" || game.rally >= 3) && incoming && dx < 67 && dy > -16 && dy < 86 && Math.random() < skill.power;
    const boostedPower = tier > 0 && player.powerBoost && !player.cool && incoming &&
      dx < (31 + tier * 9) * reach && dy > -17 && dy < (36 + tier * 12) * reach;
    return { move, jump, dive, power: boostedPower || ordinaryPower };
  };
}

export const internationalRunSpeed = [1.06, 1.08, 1.10];
const internationalStyles = [
  { reaction: 1000 / 30, margin: 10, jumpTime: 11, windup: 3.5, ready: 906, attack: 0 },
  { reaction: 25, margin: 8, jumpTime: 13, windup: 4.5, ready: 829, attack: 1 },
  { reaction: 1000 / 60, margin: 6, jumpTime: 15, windup: 5, ready: 852, attack: 2 },
];
const gravity = T.gravity * T.ballGravity * (1000 / 60) ** 2 / 1000;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

function internationalBot(side, round, coach) {
  const style = internationalStyles[round];
  const ready = side ? style.ready : 1200 - style.ready;
  const onCourt = x => side ? x >= 600 : x < 600;
  const betweenLines = x => side ? clamp(x, 632, 1162) : clamp(x, 38, 568);
  let wait = 0, move = 0, offset = 0;

  return game => {
    const player = game.players[side];
    const { position: torso, velocity: body } = player.torso;
    const speed = game.runSpeed(player);
    const steer = (target, margin = style.margin - offset * 2) => {
      const delta = betweenLines(target) - torso.x - body.x * (player.speedMs ? 3.5 : 2.8);
      return Math.abs(delta) > margin ? Math.sign(delta) : 0;
    };
    if (game.phase !== "live") {
      wait = 0;
      if (game.phase === "serve") offset = coach?.level ?? 0;
      const serveX = side ? 895 : 305;
      return { move: game.phase === "serve" ? steer(game.server === side ? serveX + player.dir * 13 : ready) : 0 };
    }
    wait -= T.dt;
    if (wait > 1e-7) return { move };
    wait = style.reaction - offset * 8;

    const { position: ball, velocity, circleRadius: radius } = game.ball;
    const yAfter = frames => ball.y + velocity.y * frames + gravity * frames ** 2 / 2;
    const xAfter = frames => {
      const span = 1200 - 2 * radius;
      const unbounded = ball.x + velocity.x * frames - radius;
      const wrapped = ((unbounded % (2 * span)) + 2 * span) % (2 * span);
      return radius + span - Math.abs(wrapped - span);
    };
    const downTo = y => {
      if (ball.y >= y && velocity.y >= 0) return 0;
      return Math.max(0, (-velocity.y + Math.sqrt(Math.max(0, velocity.y ** 2 + 2 * gravity * (y - ball.y)))) / gravity);
    };
    const sand = downTo(T.floor - radius);
    const timeAcross = (600 - ball.x) / velocity.x;
    const ownSide = onCourt(ball.x);
    const crossing = timeAcross >= 0 && timeAcross < sand && onCourt(xAfter(sand)) && yAfter(timeAcross) < T.netTop - radius * .7;
    const leaving = ownSide && game.lastTouch === side && velocity.x * player.dir > 2.8 && !onCourt(xAfter(sand));
    if (leaving || (!ownSide && !crossing)) {
      move = steer(ready + clamp((ball.x - 600) * .12, -42, 42));
      return { move };
    }

    const reach = 38 * player.size;
    const standing = downTo(T.floor - (57 + 35) * player.size - radius * .65);
    const grounded = player.ground > 0;
    let contactTime = standing;
    if (!grounded && torso.y < T.floor - 85) {
      // Follow the ball at reachable height while airborne, rather than its later landing lane.
      for (let frame = 2; frame < Math.min(20, sand); frame += 2) {
        const relativeHeight = yAfter(frame) - (torso.y + body.y * frame + .30 * frame ** 2 / 2);
        if (relativeHeight > -reach - radius && relativeHeight < 32 && onCourt(xAfter(frame))) {
          contactTime = frame;
          break;
        }
      }
    }
    move = steer(xAfter(contactTime) + player.dir * 9);
    const jumpTime = grounded ? style.jumpTime : 8;
    const jumpBall = xAfter(jumpTime), jumpHeight = yAfter(jumpTime);
    const torsoAfterJump = torso.y - T.jump * jumpTime + .30 * jumpTime ** 2 / 2;
    const reachableHigh = sand > jumpTime && onCourt(jumpBall) &&
      Math.abs(jumpBall - torso.x - body.x * 3) <= speed * jumpTime * .5 + reach * .75 &&
      jumpHeight >= torsoAfterJump - reach - radius && jumpHeight <= torsoAfterJump + 28 &&
      ball.y < torso.y - (grounded ? 82 : 64) && velocity.y > -2.5;
    const jump = reachableHigh && (grounded || (player.airJump && body.y >= 0));
    if (jump) move = steer(jumpBall + player.dir * 9);

    const sandX = xAfter(sand), remaining = Math.abs(betweenLines(sandX) - torso.x);
    const dive = grounded && !jump && !player.dive && sand > 2 && sand < 15 &&
      remaining > speed * sand * .72 + reach && remaining < T.dive * sand + reach;
    if (dive) move = Math.sign(sandX - torso.x);

    const frames = style.windup;
    const contactX = xAfter(frames) - (torso.x + body.x * frames);
    const contactY = yAfter(frames) - (torso.y + body.y * frames);
    const contactSoon = Math.abs(contactX) < reach + 17 && contactY > -reach - 18 && contactY < 35 && sand > frames * .55;
    const opponent = game.players[1 - side];
    const openCourt = opponent.dive || Math.abs(opponent.torso.position.x - (side ? 307 : 893)) > 102;
    const downAngle = torso.y < T.netTop + 15 && contactY > -20;
    const weakBall = Math.abs(velocity.x) < 7 || velocity.y > 3;
    const attack = downAngle || (weakBall && (openCourt || style.attack > 0)) || (style.attack === 2 && openCourt);
    return { move, jump, dive, power: !player.cool && !jump && contactSoon && (attack || player.powerBoost) && (offset === 0 || downAngle || openCourt || player.powerBoost) };
  };
}
