import { T } from "./physics.js";

const levels = {
  easy: { reaction: 235, lead: 4, margin: 27, error: 46, power: 0.24 },
  normal: { reaction: 105, lead: 9, margin: 16, error: 20, power: 0.66 },
  elite: { reaction: 25, lead: 15, margin: 5, error: 2, power: 1 },
  hard: { reaction: 50, lead: 13, margin: 9, error: 7, power: 0.94 },
};

export function botController(side, difficulty) {
  const skill = levels[difficulty];
  let wait = 0, move = 0;
  const readsDrives = difficulty === "hard" || difficulty === "elite";
  const base = side ? 846 : 354;
  let readyX = base, driveTarget = null;
  return game => {
    if (game.phase !== "live") {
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
        return { move, power: arrival < 5 && !player.cool };
      }
      const reach = driveTarget - torso.x;
      move = Math.abs(reach) > 9 ? Math.sign(reach) : 0;
      const dx = Math.abs(x - torso.x), dy = torso.y - y;
      const dive = !player.dive && toSand < 19 && Math.abs(reach) > 37 &&
        Math.abs(reach) < T.dive * toSand + 45;
      return { move, dive, power: !player.cool && dx < 65 && dy > -32 && dy < 77 };
    }
    const predicted = x + ball.velocity.x * skill.lead;
    const incoming = side ? predicted > 565 : predicted < 635;
    const aim = incoming ? predicted + player.dir * -10 +
      skill.error * Math.sin(game.engine.timing.timestamp / 390) : readyX;
    const target = Math.max(side ? 638 : 36, Math.min(side ? 1164 : 562, aim));
    move = Math.abs(target - torso.x) > skill.margin ? Math.sign(target - torso.x) : 0;
    const dx = Math.abs(x - torso.x), dy = torso.y - y;
    const jump = incoming && dx < 100 && dy > 112 && dy < 193 && ball.velocity.y > 1;
    const dive = incoming && dx > 62 && dx < 157 && dy < 45 && ball.velocity.y > 1;
    const power = incoming && dx < 67 && dy > -16 && dy < 86 && Math.random() < skill.power;
    return { move, jump, dive, power };
  };
}
