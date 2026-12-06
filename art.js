import { T } from "./physics.js";
const W = 1200,
  H = 480;
export function renderer(canvas, court = "beach") {
  const bg = document.createElement("canvas");
  bg.width = W * 2;
  bg.height = H * 2;
  let c = bg.getContext("2d");
  c.scale(2, 2);
  let paths;
  const path = (d, color, stroke, width = 1) => {
    let p = paths?.get(d);
    if (!p) {
      p = new Path2D(d);
      if (paths && paths.size < 256) paths.set(d, p);
    }
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  };
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const oval = (x, y, rx, ry, color) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  let seed = 47;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (court === "beach") {
  const sky = c.createLinearGradient(0, 0, 0, 262);
  sky.addColorStop(0, "#a9deda");
  sky.addColorStop(1, "#e0ecce");
  rect(0, 0, W, H, sky);
  oval(930, 89, 62, 62, "#f9e7a2");
  oval(930, 89, 51, 51, "#fff1b8");
  const cloud = (x, y, s) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    path(
      "M0 0 Q5 -9 25 -9 Q35 -29 57 -17 Q72 -38 94 -17 Q117 -21 128 -7 Q146 -8 157 0Z",
      "#f3f3d8",
    );
    c.restore();
  };
  cloud(130, 76, 0.82);
  cloud(525, 49, 0.58);
  cloud(995, 142, 0.81);
  cloud(629, 155, 0.44);
  path(
    "M0 224 Q67 205 126 215 Q196 182 235 190 Q285 167 327 192 Q379 204 412 220 Q475 218 489 227Z",
    "#9ac6ab",
  );
  path(
    "M797 223 Q857 211 894 214 Q935 186 962 199 Q999 165 1028 177 Q1071 188 1096 204 Q1157 193 1200 203 L1200 232Z",
    "#accbb0",
  );
  rect(0, 225, W, 91, "#72c9bf");
  rect(0, 226, W, 4, "#a3dacb");
  for (let i = 0; i < 130; i++) {
    const x = rnd() * W,
      y = 231 + rnd() * 76;
    path("M" + x + " " + y + "q15 -2 34 0q-18 2 -34 0", "#b7e1cf");
  }
  path(
    "M0 286 Q148 300 266 291 T556 294 T846 291 T1200 285 V480 H0Z",
    "#fbefd0",
  );
  path(
    "M0 298 Q150 309 284 301 T575 305 T850 300 T1200 297 V480 H0Z",
    "#edd29c",
  );
  path("M0 357 Q280 329 550 346 T1200 332 V480 H0Z", "#f3dbaa");
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * W,
      y = 310 + rnd() * 170;
    oval(x, y, 1 + rnd() * 1.4, 0.7, "#d9bc88");
  }
  function palm(x, y, s, flip) {
    c.save();
    c.translate(x, y);
    c.scale(s * flip, s);
    oval(3, 0, 23, 3, "#cfb486");
    path("M-10 0Q17 -48 29 -96Q38 -142 56 -178L63 -178Q48 -133 41 -91Q31 -38 8 0Z", "#9d805f");
    path("M-5 -1Q27 -58 35 -99Q44 -146 59 -175Q47 -123 39 -87Q28 -39 2 0Z", "#c5a77a");
    for (let j = 1; j < 15; j++) {
      const t = j / 15, y = -178 * t;
      const x = 60*t + 6*Math.sin(2*Math.PI*t);
      path(`M${x-5} ${y}q4 3 10 2`, null, "#836d55", 1.4);
    }
    c.translate(60, -178);
    // Each arch carries tapered, pendant leaflets on both sides of its spine.
    for (const [reach, rise, end, color] of [
      [-65,-85,-43,"#5d8b67"],[58,-88,-54,"#67936d"],[-108,-58,2,"#467961"],
      [109,-60,-5,"#528767"],[-83,-26,49,"#376e58"],[89,-32,43,"#427b5b"],
      [35,-15,67,"#3d7155"]]) {
      const spine = t => 2*(1-t)*t*rise+t*t*end;
      for (let j=1;j<24;j++) {
        const t=j/25, x=reach*t, y=spine(t);
        const length=5+17*Math.sin(t*Math.PI);
        const dx=Math.sign(reach)*length;
        path(`M${x} ${y}q${dx*.18} ${-length*.45} ${dx*.88} ${-length*.6}q${-dx*.42} ${length*.66} ${-dx*.88} ${length*.6}Z`,color);
        path(`M${x} ${y}q${dx*.46} 2 ${dx*.74} ${length}q${-dx*.7} ${-length*.42} ${-dx*.74} ${-length}Z`,color);
      }
      path(`M0 0Q${reach/2} ${rise} ${reach} ${end}`,null,color,2.3);
    }
    for (const [x,y] of [[-5,4],[5,3],[0,10]]) {
      oval(x,y,5.5,6.2,"#776344");
      oval(x-1.5,y-2,2.3,2,"#a78b59");
    }
    c.restore();
  }
  palm(-17, 323, 1.14, 1);
  palm(1221, 315, 0.93, -1);
  for (const [x, y, s] of [
    [122, 315, 0.72],
    [1094, 321, 0.88],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    path("M0 0l4 -37", null, "#a18a68", 3);
    path(
      "M-32 -31Q0 -64 39 -28Q30 -31 23 -27Q13 -32 4 -28Q-5 -33 -13 -29Q-22 -34 -32 -31",
      "#dd9b75",
    );
    path(
      "M-13 -29Q-5 -45 4 -46Q12 -42 23 -27Q13 -32 4 -28Q-5 -33 -13 -29",
      "#f7dea9",
    );
    c.restore();
  }
  for (const [x, y] of [
    [380, 83],
    [400, 73],
    [800, 112],
  ])
    path("M" + x + " " + y + "q4 -2 7 3q3 -6 8 -5", null, "#729989", 1.7);
  } else if (court === "moon") {
    const dusk = c.createLinearGradient(0, 0, 0, 330);
    dusk.addColorStop(0, "#131b38"); dusk.addColorStop(1, "#46476b");
    rect(0,0,W,H,dusk);
    for (let i=0;i<175;i++) {
      const r=.45+rnd()*1.05;
      oval(rnd()*W,rnd()*269,r,r,"#e0dff0");
    }
    c.save();
    c.translate(935,94);
    oval(0,0,49,49,"#81a9cd");
    c.beginPath(); c.arc(0,0,47,0,Math.PI*2); c.clip();
    rect(-47,-47,94,94,"#5481ac");
    path("M-49 -24Q-30 -42 -9 -34L2 -25 -11 -20 -6 -13 -22 -8 -26 3 -36 -1Z M-16 5l16 3 10 9 -14 23 -8 -14Z M18 -40l24 8 14 21 -16 5 -7 -10 -17 -1 -6 -12Z","#91bdaf");
    path("M-53 -10q30 -15 55 -7t51 -5 M-46 19q26 -12 48 -8t42 -7",null,"#c8dce0",3);
    path("M9 -52Q44 -10 7 51Q74 47 60 -38Z","#27365d66");
    c.restore();
    path("M0 269l98 -35 73 19 90 -48 68 33 95 -18 92 34 113 -51 83 43 91 -20 101 27 99 -46 117 48 80 -29v100H0Z","#62637e");
    path("M0 286Q150 227 321 273T663 268T979 255T1200 265V480H0Z","#9592a1");
    path("M0 334Q251 265 510 308T916 301T1200 293V480H0Z","#b9b4bc");
    for(let i=0;i<68;i++){
      const x=rnd()*W,y=289+rnd()*190,r=2+rnd()*(y-250)*.12;
      oval(x,y+1,r,r*.21,"#d5cfd0"); oval(x,y,r,r*.2,"#95939f");
      oval(x+r*.1,y+.7,r*.75,r*.11,"#aaa6b1");
    }
    // A small lander sits beyond the court boundary.
    c.save(); c.translate(105,272);
    path("M-14 -12l-12 15m38 -15l12 15m-54 0h10m39 0h10",null,"#58586a",2.5);
    path("M-16 -17l6 -8H9l7 8v10h-32Z","#d4b57d","#696774",1.5);
    rect(-7,-22,12,7,"#596e86"); path("M9 -24l4 -13m-4 2l8 -2",null,"#bdbbc9",2);
    c.restore();
  } else {
    const sunset=c.createLinearGradient(0,0,0,315);
    sunset.addColorStop(0,"#7688aa"); sunset.addColorStop(.65,"#e7ad9c"); sunset.addColorStop(1,"#f1cfac");
    rect(0,0,W,H,sunset); oval(275,146,35,35,"#ffe3ae");
    for(const [baseline,fill,min,max] of [[272,"#ab98a4",23,87],[306,"#807e94",31,127],[333,"#555f77",43,130]]){
      for(let x=-15;x<W;){
        const width=24+rnd()*43,height=min+rnd()*(max-min),y=baseline-height;
        rect(x,y,width,height,fill);
        if(rnd()<.45) {rect(x+width*.27,y-7,width*.46,7,fill);rect(x+width*.52,y-14,1,8,fill);}
        if(baseline>272) for(let wy=y+8;wy<baseline-4;wy+=10)
          for(let wx=x+5;wx<x+width-4;wx+=9) if(rnd()<.28) rect(wx,wy,4,2.7,"#f5d2a485");
        x+=width+3+rnd()*7;
      }
    }
    rect(0,318,W,162,"#6f7c89");
    path("M0 326H1200V480H0Z","#839299");
    // Roof coping and wire fence silhouette against the skyline.
    for(let x=0;x<=W;x+=76)rect(x,278,3,43,"#526374");
    for(let x=-42;x<W;x+=15){
      path(`M${x} 279l41 39m-41 0l41 -39`,null,"#65738180",.9);
    }
    rect(0,277,W,3,"#586779");rect(0,317,W,6,"#b0aba7");
    path("M0 433L110 372H1090L1200 433Z","#678a8f");
    for(let i=0;i<370;i++)oval(rnd()*W,332+rnd()*148,1.2,.6,"#71858d");
  }
  path("M0 433 L110 372 H1090 L1200 433Z", null, "#fff7d9", 3);
  path("M600 373 L600 433", null, "#fff7d9", 2);
  // Cache repeated court and player paths after the one-time scenery pass.
  paths = new Map();
  const drawNet = () => {
    rect(594, T.netTop, 12, 138, "#907b54");
    for (let y = T.netTop + 4; y < 416; y += 9) {
      path("M595 " + y + "l10 7m-10 0l10 -7", null, "#e6cf9b", 1.3);
    }
    rect(592, T.netTop - 2, 16, 6, "#fff3c9");
    rect(594, 302, 3, 119, "#695f45");
    rect(602, 296, 3, 124, "#786b49");
  };
  function jerseyPrint(kit) {
    const ink = kit.trim;
    switch (kit.pattern) {
      case "peaks":
        path("M-14 15V5l8 -12 5 8 6 -14 9 18v10Z",ink);
        path("M0 -2l5 -11 5 10 -5 -4Z","#95e6ff"); break;
      case "tiger":
        path("M-14 -15L-2 -9l-12 -1Z M14 -16L2 -7l12 -4Z M-14 -4L-4 2l-10 -1Z M14 -6L3 2l11 -3Z M-14 8L-3 15l-11 -2Z M14 7L3 15l11 -3Z",ink); break;
      case "stars":
        for (const x of [-10,0,10]) {
          c.save(); c.translate(x,x ? -12 : 12);
          path("M0 -5L1 -1H5L2 1L3 5L0 3L-3 5L-2 1L-5 -1H-1Z",ink);
          c.restore();
        }
        break;
      case "racing":
        rect(-12,-18,5,35,ink); rect(-5,-18,2,35,"#fff"); rect(9,-18,3,35,ink); break;
      case "diamonds":
        for (const y of [-10,11]) for (const x of [-10,0,10]) {
          c.save(); c.translate(x,y); path("M0 -5L4 0 0 5 -4 0Z",ink); c.restore();
        }
        break;
      case "pixel":
        path("M-14 15V-5h5v5h5v9h7V5h5V-3h6v18Z M-12 -15h5v5h-5Z M3 -11h5v5H3Z",ink); break;
      case "dots":
        for (let y=-12;y<=12;y+=8) for (let x=-10;x<=10;x+=10) oval(x,y,2.6,2.6,ink);
        break;
      case "split":
        path("M-14 15L14 -15V15Z",ink);
        path("M-14 9L9 -16M-9 16L14 -9",null,kit.shorts,2); break;
      case "stripe":
        rect(-12,-17,4,30,ink); rect(8,-17,4,30,ink); break;
      case "hoop": rect(-14,-4,28,7,ink); break;
      case "sash": path("M-14 -17l28 16v8l-28 -16Z",ink); break;
      case "gilded":
        path("M-14 -15l14 9 14 -9v4L0 -2l-14 -9Z M-14 -8L0 1l14 -9v2L0 3l-14 -9Z",ink);
        path("M-13 9h26",null,ink,1.5); break;
      case "wave":
        path("M-14 1Q-7 -8 0 -2T14 -5v7Q7 10 0 5T-14 8Z",ink); break;
      case "bolt": path("M5 -20L-9 1h7l-3 12L13 -9H4l7 -11Z",ink); break;
      case "check":
        for(let row=0;row<3;row++) for(let col=0;col<6;col++)
          if ((row+col)%2===0) rect(-13+col*4.3,-5+row*4.3,4.3,4.3,ink);
        break;
      case "sunburst":
        path("M-14 12l3 -30 3 24 10 -25 -6 27 17 -18 -15 22Z",ink); break;
      case "current":
        path("M-13 -17q20 3 9 16t5 14M-7 -18q20 4 10 17t5 14",null,ink,2.7); break;
      case "doubleHoop":
        rect(-14,-10,28,4,ink); rect(-14,1,28,4,ink); break;
    }
  }
  function person(p, shadow = true, showCharge = true) {
    const warm = !p.i,
      shirt = p.kit?.shirt ?? (warm ? "#ec7650" : "#369e9c"),
      shorts = p.kit?.shorts ?? (warm ? "#894b41" : "#265f67"),
      skin = p.kit?.skin ?? (warm ? "#ce8760" : "#a86a4d"),
      hair = p.kit?.hair ?? (warm ? "#553d30" : "#3c3831"),
      edge = "#534e3e",
      d = p.dir;
    const body = (b, fn) => {
      c.save();
      c.translate(b.position.x, b.position.y);
      c.rotate(b.angle);
      c.scale(d * p.size, p.size);
      fn();
      c.restore();
    };
    const shape = (x, y, w, h, r, color) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = edge;
      c.lineWidth = 1.7;
      c.stroke();
    };
    if (shadow) oval(p.torso.position.x, 424, 32, 4, "#d7ba86");
    if (showCharge && p.charge) {
      c.shadowColor = "#fff890";
      c.shadowBlur = 16;
    }
    for (const k of [3, 4, 1, 2])
      body(p.limbs[k], () => {
        const leg = k > 2;
        shape(-6, -17, 12, 36, 6, skin);
        if (leg) {
          shape(-7, -18, 14, 15, 3, shorts);
          if (p.kit) rect(-6, -7, 12, 2, p.kit.trim);
          shape(-6, 12, 19, 8, 4, skin);
        } else oval(0, 14, 6, 7, skin);
      });
    body(p.torso, () => {
      shape(-15, -22, 30, 44, 7, shirt);
      if (p.kit) jerseyPrint(p.kit);
      path("M-7 -20 Q0 -9 7 -20", null, "#ffebc0", 3);
      c.fillStyle = "#fff3ce";
      c.textAlign = "center";
      c.font = "bold 14px monospace";
      c.save();
      c.scale(p.mirroredPortrait ? -d : d, 1);
      if (p.kit) {
        c.lineWidth = 2;
        c.strokeStyle = "#324038";
        c.strokeText(p.kit.number, 0, 7);
      }
      c.fillText(p.kit?.number ?? (p.i ? "02" : "01"), 0, 7);
      c.restore();
    });
    body(p.limbs[0], () => {
      shape(-14, -14, 29, 29, 11, skin);
      path(
        "M-14 2Q-20 -10 -11 -17Q-9 -22 -2 -18Q8 -23 15 -14L14 -7Q3 -12 -5 -6L-8 3Z",
        hair,
        edge,
        1.5,
      );
      rect(-14, -9, 29, 4, shirt);
      oval(9, -1, 1.7, 2, edge);
      oval(14, 3, 3, 3, skin);
    });
    c.shadowBlur = 0;
  }
  const badges = {
    growth: { color: "#ec9656", label: "GROW" },
    jump: { color: "#49aeb1", label: "2× JUMP" },
    speed: { color: "#e69583", label: "SPEED" },
  };
  function badge(type, x, y, scale, label, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.save();
    c.rotate(tilt);
    c.lineJoin = "round";
    c.lineCap = "round";
    const ink = "#324e49", cream = "#fff4cf";
    // A cream keyline keeps each silhouette readable against sea and sand.
    function sticker(shape, fill) {
      path(shape, fill, cream, 5);
      path(shape, null, ink, 1.6);
    }
    if (type === "growth") {
      sticker("M-18 16l2 -20h4v4h4v-4h4v-7h4v4h4v-4h4v13h3v-5h5l2 19Z", "#f2be70");
      path("M-4 16v-6q4 -9 8 0v6Z", "#aa754b");
      path("M1 -8v-13", null, ink, 2);
      path("M2 -21l12 3 -12 5Z", "#e67c53", ink, 1.2);
      path("M-14 9h4m17 -3h4", null, "#d38e51", 2);
    } else if (type === "jump") {
      sticker("M-21 12Q-11 11 -6 -3Q0 -19 13 -17Q19 -17 21 -10Q11 -14 9 -5Q7 5 20 8Q13 19 1 14Q-8 19 -21 12Z", "#55bbc0");
      path("M-4 -5Q4 -20 15 -15Q18 -14 19 -12Q11 -15 7 -8Q4 -5 3 -9Q0 -10 -4 -5Z", cream);
      path("M-12 10Q-4 8 0 0M-1 10q6 3 12 0", null, "#247f8c", 2);
    } else {
      c.rotate(0.68);
      sticker("M0 -23Q14 -12 10 7Q8 18 4 21L0 18 -4 21Q-11 12 -10 -1Q-10 -14 0 -23Z", "#f19778");
      path("M-9 -3l18 -8 1 5 -20 8Z", cream);
      path("M-9 6l19 -9 -1 5 -16 8Z", "#509c9c");
      path("M0 -18v6M0 12v4", null, ink, 1.4);
    }
    c.restore();
    if (label) {
      c.font = "bold 10px system-ui";
      c.textAlign = "center";
      const width = c.measureText(badges[type].label).width + 14;
      c.fillStyle = ink;
      c.beginPath();
      c.roundRect(-width / 2, 25, width, 15, 7);
      c.fill();
      c.fillStyle = cream;
      c.fillText(badges[type].label, 0, 36);
    }
    c.restore();
  }
  function drawPickupBurst(g) {
    const burst = g.pickupBurst;
    if (!burst) return;
    const t = (g.engine.timing.timestamp - burst.start) / 640;
    if (t >= 1) return;
    const spread = 1 - (1 - t) ** 2;
    c.save();
    c.translate(burst.x, burst.y);
    c.globalAlpha = (1 - t) ** 2;
    c.strokeStyle = "#fffae2";
    c.lineWidth = 3 * (1 - t);
    c.beginPath();
    c.arc(0, 0, 19 + 35 * spread, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = Math.max(0, 1 - t * 2.8);
    badge(burst.type, burst.drift * t, -8 * t, 1 + spread * 0.45, false);
    for (let i = 0; i < 22; i++) {
      const angle = i * 2.4;
      const radius = 13 + spread * (19 + (i * 17) % 30);
      const x = Math.cos(angle) * radius + burst.drift * spread;
      const y = Math.sin(angle) * radius - 15 * spread + 31 * t * t;
      c.globalAlpha = (1 - t) ** (0.7 + (i % 4) * 0.35);
      const size = (2 + i % 3) * (1 - t * 0.85);
      oval(x, y, size, size * 0.68, [badges[burst.type].color, "#fff9da", "#eabd79"][i % 3]);
    }
    c.restore();
  }
  const trail = [];
  const trailLifetime = 145;
  const trailStartSpeed = 12;
  let trackedBall;
  function drawTrail(game) {
    const ball = game.ball;
    if (ball !== trackedBall || game.phase !== "live") {
      trail.length = 0;
      trackedBall = ball;
      if (game.phase !== "live") return;
    }
    const now = performance.now();
    while (trail.length && now - trail[0].time >= trailLifetime) trail.shift();
    const strength = Math.min(1, Math.max(0, (ball.speed - trailStartSpeed) /
      (T.powerSpeed - trailStartSpeed)));
    if (strength || trail.length) {
      trail.push({ ...ball.position, time: now, strength });
    }
    c.save();
    c.lineCap = "round";
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      const intensity = b.strength * (1 - (now - a.time) / trailLifetime);
      if (intensity <= 0) continue;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.globalAlpha = 0.72 * intensity;
      c.strokeStyle = "#f59a4c";
      c.lineWidth = 30 * intensity;
      c.stroke();
      c.strokeStyle = "#fff3ac";
      c.lineWidth = 14 * intensity;
      c.stroke();
    }
    c.restore();
    if (!trail.some(point => point.strength > 0)) trail.length = 0;
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function victory(g, w, h) {
    const elapsed = (T.winScreenMs - g.timer) / 1000;
    const time = reducedMotion.matches ? 0 : elapsed;
    const enter = reducedMotion.matches ? 1 : 1 - (1 - Math.min(1, elapsed / 0.42)) ** 3;
    const blue = g.server === 1;
    const banner = blue ? "#236ca0" : "#ad491e";
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = enter;
    rect(0, 0, w, h, banner);
    const unit = Math.min(w / 650, h / 340);
    c.translate(w / 2, h / 2);
    c.scale(unit, unit);
    c.save();
    c.translate(-156, 0);
    c.rotate(time * 0.05);
    const reach = Math.hypot(w, h) / unit;
    for (let i = 0; i < 18; i++) {
      c.rotate(Math.PI / 9);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(reach, 0);
      c.lineTo(reach, reach * 0.13);
      c.fillStyle = blue ? "#347ba8" : "#bc5629";
      c.fill();
    }
    c.restore();
    c.save();
    c.translate(-156 - 65 * (1 - enter), 3 + 2 * Math.sin(time * 4));
    oval(0, 0, 104, 104, "#ffdf91");
    c.scale(1.83, 1.83);
    const pose = (x, y, angle) => ({position: {x, y}, angle});
    const wave = 0.09 * Math.sin(time * 7);
    person({i: g.server, kit: g.players[g.server].kit, dir: 1, size: 1, torso: pose(0, 2, -0.06),
      limbs: [pose(0, -29, 0.08), pose(-24, -23, 2.35 + wave),
        pose(24, -24, -2.45 - wave), pose(-11, 35, 0.19), pose(13, 35, -0.22)]}, false);
    c.restore();
    c.translate(40 * (1 - enter), 0);
    c.fillStyle = "#fff4cf";
    c.textAlign = "left";
    c.font = "bold 22px system-ui";
    c.fillText(g.names?.[g.server] ?? (blue ? "PLAYER 2" : "PLAYER 1"), -19, -40, 300);
    c.font = "italic 900 79px Georgia";
    c.fillStyle = "#303f3a";
    c.fillText("Wins!", -16, 40);
    c.fillStyle = "#fff4cf";
    c.fillText("Wins!", -20, 35);
    c.font = "bold 22px system-ui";
    c.fillText(g.score[0] + "  –  " + g.score[1], -16, 80);
    c.restore();
  }
  function drawLesson(g, lesson) {
    const { index, state, target, elapsed } = lesson;
    const t = reducedMotion.matches ? 0 : g.engine.timing.timestamp / 1000;
    const pulse = Math.sin(t * 5);
    const ok = state === "success" || state === "done";
    const powerLesson = index >= 5 && !ok;
    const color = ok || (powerLesson && lesson.hitNow) ? "#83ffad" : "#ffe778";
    const y = index < 2 ? 384 : index === 2 ? 224 : lesson.cue;
    c.save();
    c.translate(target, y);
    c.shadowColor = "#204b47";
    c.shadowBlur = 6;
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0,0,32 + pulse * 3,0,Math.PI*2);
    c.stroke();
    if (powerLesson && state !== "retry" && state !== "attempt") {
      const now = lesson.hitNow;
      c.fillStyle = now ? "#17543b" : "#29483f";
      c.beginPath();
      c.roundRect(47, -18, 142, 36, 11);
      c.fill();
      c.fillStyle = color;
      c.font = "800 18px system-ui";
      c.textAlign = "center";
      c.fillText(now ? "TAP SPACE" : "WAIT", 118, 6);
    }
    if (index < 2 && !ok) {
      c.translate(0,-57 + 5*pulse);
      path("M-17 -7L0 6 17 -7V4L0 17 -17 4Z",color);
    }
    if (ok) {
      const progress = Math.min(1,elapsed/900);
      c.globalAlpha = 1-progress;
      for (let i=0;i<18;i++) {
        c.rotate(Math.PI/9);
        rect(35+progress*(i%2 ? 56 : 100),-3,11,6,i%3 ? "#fff7b3" : "#ff9867");
      }
    }
    c.restore();
  }
  function draw(g, tutorial) {
    const scale = Math.min(2, devicePixelRatio || 1),
      w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c = canvas.getContext("2d");
    const skyTop = Math.min(0, g.ball.position.y - 60);
    const zoom = Math.min(w / W, h / (H - skyTop));
    const left = (w - W * zoom) / 2;
    const top = h - H * zoom;
    c.setTransform(1, 0, 0, 1, 0, 0);
    rect(0, 0, w, h, { beach: "#a9deda", moon: "#131b38", city: "#7688aa" }[court]);
    c.drawImage(bg, 0, top, w, H * zoom);
    c.setTransform(zoom, 0, 0, zoom, left, top);
    c.drawImage(bg, 0, 0, W, H);
    if (g.mode === "training") {
      path("M600 373H1090L1200 433H600Z", "#82cbc94a", "#fff7dc", 2);
      path("M697 389h60m75 21h89m81 -24h36", null, "#ffffff86", 2);
    }
    if (g.mode !== "demo") drawTrail(g);
    drawNet();
    const playing = g.phase === "live" || g.phase === "serve";
    if (playing && g.pickup) {
      const sway = Math.sin(g.engine.timing.timestamp / 370);
      c.save();
      c.globalAlpha = Math.min(1, g.pickup.remainingMs / T.pickupFadeMs);
      badge(g.pickup.type, g.pickup.x, g.pickup.y + 1.8 * sway, 1, true, 0.06 * sway);
      c.restore();
    }
    drawPickupBurst(g);
    g.players.forEach(p => {
      person(p, true, g.mode !== "demo");
      if (!playing) return;
      const effects = Object.keys(badges).filter(type =>
        type === "growth" ? p.growthMs : type === "jump" ? p.airJump : p.speedMs);
      effects.forEach((type, i) => badge(type,
        p.torso.position.x + (i - (effects.length - 1) / 2) * 21,
        p.limbs[0].position.y - 30 * p.size, 0.44, false));
    });
    if (tutorial) drawLesson(g, tutorial);
    if (!tutorial || tutorial.index >= 3)
      drawBall(g.ball.position.x, g.ball.position.y, g.ball.angle);
    if (g.phase === "won" && g.timer <= T.winScreenMs) victory(g, w, h);
  }
  function drawBall(x, y, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle - 0.4);
    oval(0, 0, 22, 22, "#fff2ce");
    c.save();
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.clip();
    path("M-7 -8 Q-2 -24 13 -23 L24 -12 Q4 -14 -7 -8", "#f08154");
    path("M-7 -8 Q14 -6 23 4 L18 20 Q7 1 -7 -8", "#efc751");
    path("M-7 -8 Q6 8 1 24 L-14 22 Q-3 8 -7 -8", "#468f9e");
    path("M-7 -8 Q-19 6 -24 1 L-24 -11Q-14 -8 -7 -8", "#ed8460");
    c.restore();
    oval(-7, -8, 3.6, 3, "#faf0cf");
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.strokeStyle = "#495749";
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();
  }

  const part = (x,y,angle) => ({position:{x,y}, angle});
  function athlete(kit,x,y,size,pose,dir=1) {
    c.save();
    c.translate(x,y);
    c.scale(size,size);
    if (pose === "dive") c.rotate(dir * 1.15);
    if (pose === "receive") c.rotate(dir * 0.27);
    const spike = pose === "spike";
    const hold = pose === "hold" || pose === "receive";
    const blocking = pose === "block";
    person({kit, i:0, dir, size:1, torso:part(0,0,spike ? .31 : 0),
      limbs:[
        part(spike ? 9 : 0,-31,spike ? .32 : 0),
        blocking ? part(-22*dir,-20,2.5*dir) : part(-21*dir,-4,dir*(spike ? .94 : .32)),
        blocking ? part(24*dir,-23,-2.43*dir) : spike ? part(26,-27,-2.53) : pose === "dive" ? part(18*dir,-29,-2.85*dir) : hold ? part(26*dir,-8,-1.31*dir) : part(20*dir,-3,-.34*dir),
        spike ? part(-20,26,.94) : part(-12*dir,34,.17*dir),
        spike ? part(9,32,-.34) : part(12*dir,34,-.17*dir),
      ]}, false);
    c.restore();
  }
  draw.cupPlayers = (poster, tier, kits) => {
    const previous = c;
    c = poster.getContext("2d");
    const scenes = [
      { left: ["hold", 89, 343], right: ["receive", 314, 351], ball: [161, 300] },
      { left: ["spike", 95, 268], right: ["dive", 308, 389], ball: [176, 211] },
      { left: ["block", 115, 294], right: ["hold", 303, 340], ball: [218, 199] },
      { left: ["spike", 110, 243], right: ["block", 281, 264], ball: [196, 177] },
    ];
    const scene = scenes[tier];
    for (const [i, [pose, x, y]] of [scene.left, scene.right].entries()) {
      oval(x, 431, 51, 8, "#233e3955");
      athlete(kits[i], x, y, 1.65, pose, i ? -1 : 1);
    }
    drawBall(...scene.ball, 0.85);
    c = previous;
  };
  draw.soloPoster = (mode, kits) => {
    const poster = document.createElement("canvas");
    poster.width = 600;
    poster.height = 680;
    poster.setAttribute("aria-hidden", "true");
    const previous = c;
    c = poster.getContext("2d");
    c.scale(2, 2);
    const sky = c.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, {classic:"#e78b63", training:"#67bbc2", tournament:"#7975a9"}[mode]);
    sky.addColorStop(1, "#ffe2aa");
    rect(0, 0, 300, 340, sky);
    oval(236, 129, 41, 41, "#fff1be96");
    path("M0 235Q60 206 123 231T300 222V263H0Z", "#617e7866");
    rect(0, 247, 300, 38, "#65b3ad");
    path("M0 270Q55 280 140 271T300 267V340H0Z", "#f6dbab");
    path("M0 282L300 290M0 329L300 322", null, "#fff4d1", 3);
    if (mode === "classic") {
      oval(76,303,42,6,"#b9936366");
      oval(229,303,39,6,"#b9936366");
      path("M14 177l35 -15M19 201l23 -12",null,"#fff4cd",4);
      rect(146,205,9,100,"#876a53");
      rect(143,202,15,7,"#fff5cf");
      for (let y=212;y<300;y+=10)
        path(`M147 ${y}l7 7m-7 0l7 -7`,null,"#f0d59c",1.3);
      athlete(kits[0],76,194,1.43,"spike");
      athlete(kits[1],226,218,1.43,"block",-1);
      path("M132 107l-6 -15m25 12 4 -18m11 29 16 -10",null,"#fff6cf",4);
      drawBall(147,135,.88);
    } else if (mode === "training") {
      oval(132,306,57,7,"#b9936366");
      athlete(kits[1],125,211,1.76,"hold");
      drawBall(201,184,.15);
    } else {
      for (const [i,x,y,size] of [[1,61,227,1.18],[2,237,227,1.18],[0,149,222,1.65]]) {
        oval(x,y+size*53,31*size,5,"#a8805866");
        athlete(kits[i],x,y,size,"stand",x>150?-1:1);
      }
      path("M0 102Q150 147 300 102",null,"#5f5358",2);
      for(let x=12;x<300;x+=25) {
        const y=102+90*(x/300)*(1-x/300);
        path(`M${x-8} ${y}h16l-8 15Z`,x%2 ? "#fa9562" : "#fff1bf");
      }
    }
    c = previous;
    return poster;
  };
  draw.uniform = (target, kit) => {
    const previous = c;
    c = target.getContext("2d");
    c.save();
    c.scale(target.width / 76, target.height / 76);
    c.translate(38,26);
    const silhouette = "M-7 -21Q0 -15 7 -21L15 -18 23 -9 17 -4 14 -8 14 19Q0 22 -14 19L-14 -8 -17 -4 -23 -9 -15 -18Z";
    path(silhouette, kit.shirt, "#253c39", 1.5);
    c.save();
    c.clip(new Path2D(silhouette));
    jerseyPrint(kit);
    path("M-23 -10l7 6m32 0l7 -6M-14 17q14 3 28 0",null,kit.trim,1.5);
    path("M-7 -21Q0 -10 7 -21",null,kit.trim,2);
    c.font = "bold 11px monospace";
    c.textAlign = "center";
    c.strokeStyle = "#243a37";
    c.lineWidth = 1.6;
    c.strokeText(kit.number,0,8);
    c.fillStyle = "#fff5cf"; c.fillText(kit.number,0,8);
    c.restore();
    path("M-13 24Q0 26 13 24L16 43l-13 2 -3 -10 -3 10 -13 -2Z", kit.shorts, "#253c39", 1.5);
    path("M-13 27Q0 29 13 27M-15 40l11 2m8 0l11 -2", null, kit.trim, 1.8);
    c.restore();
    c = previous;
  };
  draw.portrait = (canvas, kit, hero = false, side = 0) => {
    const previous = c;
    c = canvas.getContext("2d");
    c.save();
    c.scale(canvas.width / 100, canvas.height / 100);
    if (hero) {
      c.clearRect(0, 0, 100, 100);
      c.translate(50, 48);
      c.scale(side ? -0.88 : 0.88, 0.88);
    } else {
    rect(0, 0, 100, 100, "#f3dfac");
    path("M0 76L100 34v66H0Z", "#e4c88e");
    c.translate(50, 85);
    c.scale(1.58, 1.58);
    }
    const part = (x,y,angle) => ({position:{x,y}, angle});
    person({i: 0, kit, mirroredPortrait: hero && side === 1, dir: 1, size: 1, torso: part(0,0,-0.07),
      limbs: [part(1,-30,.07),part(-19,0,.32),hero ? part(22,-17,-1.18) : part(20,-3,-.48),
        part(-10,33,.1),part(11,33,-.1)]}, false);
    c.restore();
    c = previous;
  };
  draw.preview = target => {
    const previous = c;
    c = target.getContext("2d");
    c.save();
    c.scale(target.width / W, target.height / H);
    c.drawImage(bg, 0, 0, W, H);
    drawNet();
    c.restore();
    c = previous;
  };
  return draw;
}
