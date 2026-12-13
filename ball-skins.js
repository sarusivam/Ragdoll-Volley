export const ballSkins = [
  { id: "sunset", name: "Sunset Volley", price: 0, colors: ["#fff1cd", "#e45136", "#195667", "#f8af39"] },
  { id: "classic", name: "Classic Volleyball", price: 45, colors: ["#fffaf0", "#d3dde1", "#96a9b4", "#eef1ee"] },
  { id: "football", name: "Football", price: 75, colors: ["#f8f4dd", "#203042"] },
  { id: "lagoon", name: "Lagoon Swirl", price: 100, colors: ["#daf7df", "#007c8d", "#104658", "#fcb54a"] },
  { id: "moon", name: "Mini Moon", price: 125, colors: ["#ded4ef", "#8a779d", "#ada0c0"] },
  { id: "comet", name: "Solar Comet", price: 160, colors: ["#f9da78", "#ec5e45", "#351c50", "#fc9b49"] },
];

export function equippedBall(wallet) {
  return ballSkins.find(ball => ball.id === wallet.ball && (ball.price === 0 || wallet.balls?.includes(ball.id))) ?? ballSkins[0];
}

const shapes = new Map();
function ballPath(commands) {
  if (!shapes.has(commands)) shapes.set(commands, new Path2D(commands));
  return shapes.get(commands);
}

// Every skin uses the same circular silhouette and the same shading.
export function paintBall(ctx, x, y, radius, angle, skin = ballSkins[0]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 22, radius / 22);
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(angle);
  const [base, first, second, third] = skin.colors;
  const fill = (shape, color) => {
    ctx.fillStyle = color;
    ctx.fill(ballPath(shape));
  };
  ctx.fillStyle = base;
  ctx.fillRect(-22, -22, 44, 44);
  if (skin.id === "moon") {
    for (const [cx, cy, rx, ry] of [[-9,-9,6,4],[10,-11,4,3],[9,7,7,5],[-12,10,4,3],[0,15,3,2],[19,1,3,4]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, rx, ry + 1, -.4, 0, Math.PI * 2);
      ctx.fillStyle = "#eee4f4";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, -.4, 0, Math.PI * 2);
      ctx.fillStyle = (rx > 5 ? first : second);
      ctx.fill();
    }
  } else if (skin.id === "football") {
    fill("M0 -8L8 -2L5 8H-5L-8 -2ZM-24 -8L-17 -13L-13 -4L-19 3L-25 0ZM8 -23L16 -18L15 -11L7 -13L4 -19ZM21 4L25 11L20 18L12 17L13 10ZM-9 18L-2 15L4 21L0 27L-9 25Z", first);
    ctx.strokeStyle = "#7e8587";
    ctx.lineWidth = .8;
    ctx.stroke(ballPath("M0 -8L4 -19M8 -2L15 -11M5 8L13 10M-5 8L-9 18M-8 -2L-13 -4"));
  } else {
    fill("M-5 -5Q-5 -17 5 -22L22 -22L20 -14Q4 -15 -5 -5Z M-5 -5Q-13 -4 -24 5L-24 -13Q-14 -12 -5 -5Z", first);
    fill("M-5 -5Q7 -11 22 -6L24 5L17 17Q13 3 -5 -5Z", second);
    fill("M-5 -5Q0 7 -7 23L-23 20Q-12 14 -5 -5Z M-5 -5Q9 3 10 24H1Q4 11 -5 -5Z", third);
    ctx.strokeStyle = skin.id === "classic" ? "#718594" : "#fff4d8b0";
    ctx.lineWidth = .75;
    ctx.stroke(ballPath("M-5 -5Q-5 -17 5 -22M-5 -5Q7 -11 22 -6M-5 -5Q0 7 -7 23M-5 -5Q-13 -4 -24 5"));
  }
  ctx.rotate(-angle);
  const light = ctx.createRadialGradient(-8, -10, 1, -2, -3, 27);
  light.addColorStop(0, "#fffce78c");
  light.addColorStop(.49, "#ffffff00");
  light.addColorStop(1, "#10192c63");
  ctx.fillStyle = light;
  ctx.fillRect(-22, -22, 44, 44);
  ctx.restore();
}
