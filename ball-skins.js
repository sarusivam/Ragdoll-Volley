export const ballSkins = [
  { id: "sunset", name: "Sunset Volley", price: 0, colors: ["#fff0c9", "#e45136", "#195667", "#f8af39"] },
  { id: "classic", name: "Classic Volleyball", price: 45, colors: ["#fff9ea", "#d3dde1", "#96a9b4", "#eef1ee"] },
  { id: "football", name: "Football", price: 75, colors: ["#f6ebd6", "#203042"] },
  { id: "lagoon", name: "Lagoon Swirl", price: 100, colors: ["#d2ecda", "#007c8d", "#104658", "#fcb54a"] },
  { id: "moon", name: "Mini Moon", price: 125, colors: ["#d7c9dd", "#8a779d", "#ada0c0"] },
  { id: "comet", name: "Solar Comet", price: 160, colors: ["#f4ce7b", "#ec5e45", "#351c50", "#fc9b49"] },
];

export function equippedBall(wallet) {
  return ballSkins.find(ball => ball.id === wallet.ball && (ball.price === 0 || wallet.balls?.includes(ball.id))) ?? ballSkins[0];
}

const shapes = new Map();
function ballPath(commands) {
  if (!shapes.has(commands)) shapes.set(commands, new Path2D(commands));
  return shapes.get(commands);
}

// The four Sunset panels follow the original court-ball curves.
const sunsetPanels = [
  "M-7 -8Q-2 -24 13 -23L24 -12Q4 -14 -7 -8Z",
  "M-7 -8Q14 -6 23 4L18 20Q7 1 -7 -8Z",
  "M-7 -8Q6 8 1 24L-14 22Q-3 8 -7 -8Z",
  "M-7 -8Q-19 6 -24 1L-24 -11Q-14 -8 -7 -8Z",
];

export function paintBall(ctx, x, y, radius, angle, skin = ballSkins[0]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 22, radius / 22);
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(angle);
  const fill = (shape, color) => {
    ctx.fillStyle = color;
    ctx.fill(ballPath(shape));
  };
  const seam = (shape, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(ballPath(shape));
  };
  const oval = (x, y, rx, ry, color) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -.3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  ctx.fillStyle = skin.colors[0];
  ctx.fillRect(-22, -22, 44, 44);

  switch (skin.id) {
    case "sunset":
      sunsetPanels.forEach((shape, i) => fill(shape, ["#f08154", "#efc751", "#468f9e", "#ed8460"][i]));
      seam(sunsetPanels.join(" "), "#fff0c9", 1.25);
      break;
    case "classic":
      fill("M-21 14Q-10 15 1 4Q10 -8 25 -9L24 3Q12 4 6 13L3 23L-18 24Z", "#d9dfde");
      fill("M-20 -24L11 -24Q17 -13 7 -7Q0 -12 -13 -9L-22 -4Z", "#eeeade");
      seam("M-24 -3Q-8 -14 7 -7Q17 -13 11 -24M7 -7Q5 8 -12 18M3 2Q12 -7 23 -8M-2 9Q10 4 22 8", "#718796", 1.45);
      break;
    case "football":
      seam("M0 -8L3 -21M8 -2L20 -7M5 8L15 17M-5 8L-11 20M-8 -2L-21 -8", "#7e827f", 1.3);
      fill("M0 -9L9 -2L6 8H-6L-9 -2Z M-25 -11L-17 -14L-14 -5L-21 1L-25 -2Z M-2 -24L8 -24L9 -19L3 -15L-4 -20Z M23 -13L26 -4L20 1L16 -6L18 -12Z M16 12L24 15L18 23L10 23L9 17Z M-15 15L-7 20L-6 25L-19 24L-21 19Z", "#263645");
      break;
    case "lagoon":
      fill("M-24 -16Q-12 -26 4 -23Q19 -18 14 -7Q8 2 -6 0Q-17 0 -23 8Z", "#258c90");
      fill("M23 -13Q24 1 9 8Q-2 14 -20 9Q-14 21 2 24L24 23Z", "#226171");
      seam("M14 -7Q8 2 -6 0Q-17 0 -23 8M24 -4Q16 10 0 12", "#bde5d2", 1.65);
      fill("M-23 10Q-14 16 -6 14Q-10 20 -14 20Z", "#edb75b");
      break;
    case "moon":
      fill("M-22 15Q-12 3 1 8Q13 10 25 1L24 24H-24Z", "#b1a5bc");
      for (const [cx, cy, rx, ry] of [[-9,-8,7,5],[9,5,8,5],[9,-13,4,3],[-9,14,4,3]]) {
        oval(cx, cy + 1.2, rx + .9, ry + .9, "#e9dde8");
        oval(cx, cy, rx, ry, "#887b9e");
        oval(cx + .6, cy + .8, rx * .75, ry * .64, "#a99ab7");
      }
      break;
    case "comet":
      fill("M-25 -18Q-2 0 13 -15Q19 -21 23 -17L24 24H-24Z", "#ee9260");
      fill("M-23 15Q-6 16 4 0Q14 -15 23 -10L25 25H-24Z", "#583b64");
      fill("M-22 10Q-3 11 6 -5Q10 -13 16 -13Q22 -12 21 -7Q19 -2 12 -3Q0 16 -22 10Z", "#f4c565");
      seam("M-23 16Q-8 18 2 6", "#fff0cd", 1.35);
      break;
  }
  ctx.rotate(-angle);
  const light = ctx.createRadialGradient(-8, -10, 1, -3, -5, 32);
  light.addColorStop(0, "#fff9eb50");
  light.addColorStop(.57, "#ffffff00");
  light.addColorStop(1, skin.id === "classic" ? "#506d8552" : "#23283e38");
  ctx.fillStyle = light;
  ctx.fillRect(-22, -22, 44, 44);
  ctx.restore();
}
