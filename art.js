import { paintBall } from "./ball-skins.js";
import { T } from "./physics.js";
const W = 1200,
  H = 480;
export function renderer(canvas, court = "beach") {
  const bg = document.createElement("canvas");
  bg.width = W * 2;
  bg.height = H * 2;
  let moonEdges;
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
  sky.addColorStop(0, "#75d8ec");
  sky.addColorStop(1, "#fff1c5");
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
  rect(0, 225, W, 91, "#32b7c2");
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
  } else if (court === "rain") {
    const sky = c.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, "#294b60");
    sky.addColorStop(1, "#779e98");
    rect(0, 0, W, H, sky);
    path("M0 154Q102 100 222 178T427 167Q564 85 693 160T941 146Q1100 92 1200 151V315H0Z", "#426b6c");
    path("M0 202Q120 129 240 206T463 208T752 196T1010 196Q1110 137 1200 185V327H0Z", "#315b59");
    function rainforestTree(x, ground, scale, distant) {
      c.save();
      c.translate(x, ground);
      c.scale(scale, scale);
      const bark = distant ? "#406765" : "#263f3b";
      const foliage = distant ? "#527e73" : "#205246";
      const leaves = distant ? "#618c7d" : "#326e53";
      path("M-30 0Q-12 -17 -10 -48L-8 -198H8L12 -50Q13 -19 34 0L12 -5 2 -13 -10 -5Z", bark);
      path("M1 -62Q1 -97 7 -131L5 -181", null, distant ? "#527a73" : "#416254", 3);
      path("M-3 -139Q-27 -163 -61 -178M5 -151Q30 -174 66 -187", null, bark, 8);
      for (const [cx, cy, rx, ry] of [[-64,-184,47,24], [59,-191,51,26], [-27,-206,49,31], [22,-218,58,34], [4,-181,61,23]]) {
        oval(cx, cy, rx, ry, foliage);
        for (let i = 0; i < 13; i++) {
          const angle = rnd() * Math.PI * 2;
          const spread = .22 + rnd() * .63;
          const size = 4 + rnd() * 8;
          oval(cx + Math.cos(angle) * rx * spread, cy - 4 + Math.sin(angle) * ry * spread,
            size * 1.65, size, i % 3 ? leaves : foliage);
        }
      }
      if (!distant) {
        path("M-64 -181Q-70 -149 -59 -121M55 -181Q61 -152 48 -123M29 -187Q34 -157 26 -143", null, "#56886a", 2.4);
        path("M-61 -134q-12 -6 -13 -13q12 1 13 13M51 -140q11 -4 15 -13q-12 0 -15 13", "#78a777");
      }
      c.restore();
    }
    for (let i = 0; i < 13; i++) {
      rainforestTree(i * 99 + rnd() * 29 - 22, 307, .47 + rnd() * .39, true);
    }
    for (const [x, y, scale] of [[35,319,1.26],[164,308,.8],[273,300,.64],[926,302,.67],[1038,307,.9],[1173,320,1.25]]) {
      rainforestTree(x, y, scale, false);
    }
    for (const [edge, direction] of [[8, 1], [1192, -1]]) {
      for (let i = 0; i < 34; i++) {
        const x = edge + direction * rnd() * 285;
        const y = 292 + rnd() * 19;
        const height = 9 + rnd() * 26;
        const lean = (rnd() - .5) * 30;
        path(`M${x} ${y}q${lean*.25} ${-height*.7} ${lean} ${-height}q${-lean*.42} ${height*.75} ${-lean} ${height}Z`,
          i % 3 ? "#365d4a" : "#527653");
      }
    }
    rect(0, 303, W, 177, "#557b75");
    rect(0, 345, W, T.floor - 345, "#758f82");
    path(`M0 348H1200M0 ${T.floor}H1200M0 348V${T.floor}M1200 348V${T.floor}`, null, "#dce7cb", 2);
    rect(0, T.floor + 2, W, 56, "#48665d");
    for (let i=0;i<65;i++) {
      const x=rnd()*W, y=309+rnd()*161;
      oval(x,y,5+rnd()*23,1+rnd(),"#b5d2c843");
    }
  } else if (court === "roof") {
    const dusk = c.createLinearGradient(0, 0, 0, 330);
    dusk.addColorStop(0, "#111931");
    dusk.addColorStop(1, "#62466a");
    rect(0, 0, W, H, dusk);
    for (let i = 0; i < 40; i++) oval(rnd()*W, rnd()*170, 1.3, 1.3, "#aaaed2");
    for (let i = 0; i < 24; i++) {
      const x = i * 52 - 10, top = 115 + rnd() * 166;
      rect(x, top, 46, 328-top, i%2 ? "#182743" : "#253552");
      rect(x+6, top-8, 27, 8, "#26334e");
      for (let y = top + 12; y < 316; y += 18)
        for (let col = 0; col < 3; col++) if (rnd() > .42) rect(x+7+col*12, y, 5, 6, rnd()>.6 ? "#ffcb81" : "#749cab");
    }
    for (const x of [120, 1080]) {
      path(`M${x-22} 118L${x+24} 118L${x+180} 392L${x-140} 392Z`, "#fff0b718");
      rect(x-3, 110, 6, 217, "#101d32");
      rect(x-27, 101, 54, 17, "#aab6ca");
      for(let i=0;i<4;i++) rect(x-22+i*12,104,9,9,"#fff1c1");
    }
    rect(0, 302, W, 34, "#32455e");
    for(let x=0;x<W;x+=36) rect(x, 282, 3, 31, "#8294b0");
    rect(0, 286, W, 3, "#8294b0");
    rect(0, 325, W, 155, "#3c5774");
    rect(0, 350, W, T.floor - 350, "#466e82");
    path(`M0 350H1200M0 ${T.floor}H1200M0 350V${T.floor}M1200 350V${T.floor}`, null, "#e1f4ef", 2);
    rect(0, T.floor + 2, W, 56, "#33415c");
    rect(0, 439, W, 9, "#33415c");
  } else if (court === "moon") {
    const dusk = c.createLinearGradient(0, 0, 0, 330);
    dusk.addColorStop(0, "#131b38"); dusk.addColorStop(1, "#525080");
    rect(0,0,W,H,dusk);
    for (let i=0;i<175;i++) {
      const r=.45+rnd()*1.05;
      oval(3 + rnd() * (W - 6), rnd()*269, r, r, "#e0dff0");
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
    // Extend the edge colors during zoom-out before adding craters or court lines.
    moonEdges = document.createElement("canvas");
    moonEdges.width = 2;
    moonEdges.height = bg.height;
    const edges = moonEdges.getContext("2d");
    edges.drawImage(bg, 0, 0, 1, bg.height, 0, 0, 1, bg.height);
    edges.drawImage(bg, bg.width - 1, 0, 1, bg.height, 1, 0, 1, bg.height);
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
    sunset.addColorStop(0,"#736aa4"); sunset.addColorStop(.65,"#ff9379"); sunset.addColorStop(1,"#f1cfac");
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
  if (court !== "rain" && court !== "roof") {
    path("M0 433 L110 372 H1090 L1200 433Z", null, "#fff7d9", 3);
    path("M600 373 L600 433", null, "#fff7d9", 2);
  }
  // Cache repeated court and player paths after the one-time scenery pass.
  paths = new Map();
  const drawNet = () => {
    rect(594, T.netTop, 12, T.floor - T.netTop, "#907b54");
    for (let y = T.netTop + 4; y < 416; y += 9) {
      path("M595 " + y + "l10 7m-10 0l10 -7", null, "#e6cf9b", 1.3);
    }
    rect(594, T.netTop, 12, 5, "#fff3c9");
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
      case "comet":
        path("M-15 13Q-1 10 11 -13Q8 7 -15 17Z",ink);
        path("M-15 6Q-4 5 3 -5M-14 -6h3m-1.5 -1.5v3M9 10h4m-2 -2v4",null,"#ffb984",1.6);
        break;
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
  function person(p, shadow = true, showCharge = true, pose = [], blend = 1, reach = 0) {
    const warm = !p.i,
      shirt = p.kit?.shirt ?? (warm ? "#ec7650" : "#369e9c"),
      shorts = p.kit?.shorts ?? (warm ? "#894b41" : "#265f67"),
      skin = p.kit?.skin ?? (warm ? "#ce8760" : "#a86a4d"),
      hair = p.kit?.hair ?? (warm ? "#553d30" : "#3c3831"),
      edge = "#153847",
      d = p.dir;
    const previous = p.size === p.previousSize ? p.previousPose : null;
    const body = (b, fn, limb = -1) => {
      const before = previous?.[limb + 1];
      const tilt = pose[limb] ?? 0;
      c.save();
      c.translate(mix(before?.x ?? b.position.x, b.position.x, blend),
        mix(before?.y ?? b.position.y, b.position.y, blend));
      c.rotate(mix(before?.angle ?? b.angle, b.angle, blend));
      c.scale(d * p.size, p.size);
      if (tilt) {
        c.translate(0, -12);
        c.rotate(tilt);
        c.translate(0, 12);
      }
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
    if (shadow) {
      const x = p.torso.position.x;
      oval(mix(previous?.[0].x ?? x, x, blend), 424, 32 + 11 * reach, 4, "#19354242");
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
      }, k);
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
      path(p.dive || (showCharge && p.charge) ? "M4 -5l7 3M5 8h6" : "M4 6q3 5 8 0", null, edge, 1.5);
      if (p.torso.velocity?.y < -5) oval(6,7,2.4,2.8,edge);
      if (p.torso.velocity && Math.abs(p.torso.velocity.x) > 3) path("M-13 -7l-12 -2 2 4Z",shirt,edge,1);
      if (p.dive) path("M-15 -7l-13 -6 3 6 -3 4Z", shirt, edge, 1.2);
    }, 0);
    c.shadowBlur = 0;
  }
  const badges = {
    growth: { color: "#ffc17d" },
    jump: { color: "#95dce7" },
    speed: { color: "#ff9e93" },
    power: { color: "#edc29c" },
  };
  function badge(type, x, y, size, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.rotate(tilt);
    c.lineJoin = "round";
    c.lineCap = "round";
    function sticker(shape) {
      path(shape, badges[type].color, cream, 7);
      path(shape, null, ink, 2.5);
    }
    if (type === "growth") {
      sticker("M-10 -18L-23 -8L-18 3L-11 0L-12 18H12L11 0L18 3L23 -8L10 -18L5 -17Q0 -11 -5 -17Z");
      path("M0 -10L9 0H4V11H-4V0H-9Z", cream, ink, 1.8);
      path("M-10 14H10", null, ink, 1.4);
    } else if (type === "jump") {
      sticker("M0 -23L15 -12V4L10 9V17L0 22L-10 17V9L-15 4V-12Z");
      path("M-10 -10L0 -18L10 -10V-4L0 -12L-10 -4Z M-10 0L0 -8L10 0V6L0 -2L-10 6Z", cream, ink, 1.6);
      path("M-4 12H4M-2 16H2", null, ink, 1.8);
    } else if (type === "power") {
      c.scale(.88, .88);
      sticker("M-18 15Q-21 9 -18 0L-14 -12Q-11 -20 -7 -23L-1 -27Q2 -28 5 -25L10 -21Q12 -19 9 -16Q11 -15 8 -12L2 -9Q-1 -8 -6 -8Q-9 -5 -8 0L-5 7Q0 -1 8 -1Q17 -1 20 6Q24 13 17 19Q10 25 -2 25Q-16 25 -18 20Z");
      path("M-16 17Q-13 20 -4 20Q10 20 18 13Q20 11 21 9Q22 15 17 19Q10 25 -2 25Q-16 25 -18 20Z", "#ce946e");
      path("M-5 7Q-6 11 -9 14M1 10Q8 14 15 10M6 -22L8 -19M1 -20L4 -16Q2 -13 -2 -15M-6 -8Q-9 -9 -11 -12", null, ink, 1.7);
      path("M3 3Q8 1 13 4", null, "#fff0d6", 2.1);
    } else {
      sticker("M5 -14Q24 -19 25 -2Q25 13 12 15H-8L-3 9H-22L-16 3H-27L-19 -4H-11L-8 -11Z");
      path("M1 0A10 10 0 1 1 21 0A10 10 0 1 1 1 0Z", cream, ink, 1.8);
      path("M11 -10Q7 -7 8 -2Q16 -1 19 6M8 -2Q3 0 2 4", null, ink, 1.6);
      path("M-17 0H-4M-10 6H-1", null, ink, 2);
    }
    c.restore();
  }
  const team = ["#ff792e", "#329dff"];
  function playerCues(p, y, showSide) {
    const effects = [];
    if (p.growthMs > 0) effects.push(["growth", p.growthMs]);
    if (p.airJump) effects.push(["jump"]);
    if (p.speedMs > 0) effects.push(["speed", p.speedMs]);
    if (p.powerBoost) effects.push(["power"]);

    const start = showSide ? 61 : 35;
    const width = start + effects.length * 43;
    const x = Math.max(p.i ? 610 : 8, Math.min((p.i ? 1192 : 590) - width, p.torso.position.x - width / 2));
    c.save();
    c.translate(x, y - 14);
    c.beginPath();
    c.roundRect(0, 0, width, 29, 7);
    c.fillStyle = ink;
    c.strokeStyle = cream;
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    rect(3, 6, 2, 17, p.kit?.shirt ?? team[p.i]);
    path("M15 5Q16 11 20 14Q21 21 14 23Q7 22 8 16Q9 12 12 10Q11 14 14 15Q16 12 15 5Z",
      p.cool && !p.charge ? "#9aafb7" : cream);
    rect(23, 7, 6, 15, "#596c79");
    const ready = Math.max(0, 1 - p.cool / T.cooldown);
    const level = p.charge ? p.charge / T.powerMs : ready;
    rect(23, 22 - 15 * level, 6, 15 * level, p.charge ? p.kit?.shirt ?? team[p.i] : cream);
    if (showSide) {
      rect(35, 6, 20, 17, p.i ? "#a8def1" : "#ffc47f");
      c.fillStyle = ink;
      c.font = "900 12px system-ui";
      c.textAlign = "center";
      c.fillText(p.i ? "P2" : "P1", 45, 19);
    }

    effects.forEach(([type, remaining], i) => {
      const left = start + i * 43;
      rect(left, 5, 1, 19, "#ffffff40");
      badge(type, left + (remaining ? 20 : 14), 12, .42);
      if (remaining) {
        rect(left + 5, 23, 31, 3, "#596c79");
        rect(left + 5, 23, 31 * remaining / (type === "growth" ? T.growthDurationMs : T.effectMs), 3, badges[type].color);
      } else {
        c.fillStyle = cream;
        c.font = "800 13px system-ui";
        c.textAlign = "left";
        c.fillText("1×", left + 24, 22);
      }
    });
    c.restore();
  }
  const isPower = hit => hit?.type === "power" || hit?.type === "perfect";
  const limit = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
  const mix = (from, to, blend) => from + (to - from) * blend;
  function ease(value) {
    const t = limit(value, 0, 1);
    return t * t * (3 - 2 * t);
  }
  const ink = "#102b39", cream = "#fff3d6";
  function drawAthlete(p, now, reduced, active, blend) {
    const pose = [0, 0, 0, 0, 0];
    const time = now - (1 - blend) * T.dt;
    let reach = 0;
    if (active && !reduced && p.runBlend > .001) {
      const stride = mix(p.previousStride, p.stride, blend);
      const swing = Math.sin(stride) * mix(p.previousRunBlend, p.runBlend, blend);
      pose[1] = -.22 * swing;
      pose[2] = .19 * swing;
      pose[3] = .32 * swing;
      pose[4] = -.29 * swing;
    }
    if (active && p.dive) {
      const remaining = p.dive + (1 - blend) * T.dt;
      reach = reduced ? 1 : ease((T.diveMs - remaining + T.dt) / 75) * ease(remaining / 115);
      const direction = p.facing * p.dir;
      const arms = direction > 0 ? [-.17, -.4] : [.4, .17];
      pose[0] = .1 * direction * reach;
      pose[1] += arms[0] * reach;
      pose[2] += arms[1] * reach;
      pose[3] += .15 * direction * reach;
      pose[4] -= .19 * direction * reach;
      if (p.wasGrounded && reach > .05) {
        c.save();
        c.translate(p.torso.position.x, T.floor);
        c.scale(p.facing, 1);
        c.globalAlpha *= reach * .8;
        c.scale(reduced ? 1 : .75 + .35 * reach, 1);
        path("M-23 -2q-25 3 -38 0m21 -5l-15 1", null, surface.ink, 2);
        c.restore();
      }
    } else if (active && p.wasGrounded && p.jumpedAt === undefined) {
      const age = time - Math.max(p.landedAt ?? -Infinity, p.recoveredAt ?? -Infinity);
      if (age >= 0 && age < 190) {
        const settle = reduced ? .65 : ease(age / 38) * (1 - ease((age - 38) / 152));
        pose[1] += .12 * settle;
        pose[2] -= .17 * settle;
        pose[3] += .24 * settle;
        pose[4] -= .26 * settle;
        c.save();
        c.translate(p.torso.position.x, T.floor);
        c.scale(reduced ? 1 : 1 + age / 450, 1);
        c.globalAlpha *= reduced ? .65 : 1 - ease(age / 190);
        path("M-20 -4l-9 -3m49 3l9 -3", null, surface.light, 2.5);
        c.restore();
      }
    }
    person(p, true, true, pose, blend, reach);
  }

  function drawPowerFlame(p, hit, now, reduced) {
    const age = now - hit?.time;
    const released = isPower(hit) && hit.side === p.i && age >= 0 && age < 140;
    if (!p.charge && !released) return;
    const { x, y } = p.torso.position;
    const color = p.kit?.shirt ?? team[p.i];
    const trim = p.kit?.trim ?? cream;
    const flicker = reduced ? 1 : 1 + .13 * Math.sin(now / 17);
    c.save();
    c.translate(x, y - 6);
    c.scale(p.dir * p.size * flicker, p.size);
    c.globalAlpha *= released ? 1 - age / 140 : .88;
    path("M12 13Q-13 30 -37 9Q-26 12 -23 3Q-39 0 -56 -23Q-34 -13 -25 -18Q-42 -25 -45 -39Q-20 -21 -10 -23Q6 -22 12 13Z", color, ink, 1.5);
    path("M7 5Q-13 21 -30 8Q-18 10 -17 0Q-29 -5 -36 -15Q-22 -8 -12 -11Q-2 -12 7 5Z", trim);
    c.restore();
  }

  function drawContact(g, now, reduced) {
    const hit = g.hit;
    if (g.netHit && now - g.netHit.time < 115) {
      c.save();
      c.translate(g.netHit.x < 600 ? 592 : 608, g.netHit.y - 13);
      if (!reduced) c.globalAlpha = 1 - (now - g.netHit.time) / 115;
      path("M-4 0l-8 -14 12 9ZM6 -1l7 -12 -2 16Z", cream, ink, 1.5);
      c.restore();
    }
    if (!hit) return;

    const age = now - hit.time;
    const power = isPower(hit), save = hit.type === "save";
    const color = team[hit.side];
    const duration = reduced ? 140 : power ? 175 : save ? 180 : 115;
    if (age >= 0 && age < duration) {
      const spread = reduced ? 0 : age / duration;
      c.save();
      c.translate(hit.impactX, hit.impactY);
      c.rotate(Math.atan2(hit.vy, hit.vx));
      c.scale(1 + spread * .18, 1 + spread * .35);
      c.globalAlpha = 1 - spread;
      if (power) {
        path("M15 -9L59 -27 29 -5ZM21 6L67 8 29 13ZM10 18L41 30 19 24Z", color, ink, 2.5);
        path("M20 -10L50 -21 28 -8ZM26 8L53 9 30 11Z", cream);
      } else if (save) {
        path("M12 -9Q30 -22 49 -19Q28 -12 19 -3ZM11 13Q28 25 47 19Q30 18 19 8Z", color, ink, 1.8);
        path("M18 -10Q31 -18 43 -18M17 12Q30 20 41 20", null, cream, 2);
      } else {
        path("M13 -8L41 -19 21 -3ZM18 4L44 7 22 10ZM10 14L32 23 16 18Z", cream, ink, 1.6);
      }
      c.restore();
    }

    if (power && !reduced && age < 155 && g.phase === "live") {
      const ball = g.ball;
      c.save();
      c.translate(ball.position.x, ball.position.y);
      c.rotate(Math.atan2(ball.velocity.y, ball.velocity.x));
      c.globalAlpha = .85 * (1 - age / 155);
      c.scale(1 - age / 440, 1);
      path("M-18 -10L-79 -16 -26 -5ZM-21 4L-65 14 -19 10Z", color, ink, 2.4);
      path("M-23 -8L-59 -13 -28 -6Z", cream);
      c.restore();
    }

    if (save && T.floor - hit.y - g.ball.circleRadius <= 62 && age < (reduced ? 140 : 220)) {
      drawSaveDust(hit, reduced ? 0 : age / 220);
    }
  }

  // The lettering keeps its screen size while the court camera zooms.
  function drawContactCallout(g, now, reduced, scale, w, h, safeTop) {
    const hit = g.hit;
    if (!hit || hit.type === "tap") return;
    const power = isPower(hit);
    const age = now - hit.time;
    if (age < 0 || age >= (reduced ? 310 : 420)) return;
    const matrix = c.getTransform();
    const width = w / scale, height = h / scale;
    const hitX = (matrix.a * hit.x + matrix.e) / scale;
    const hitY = (matrix.d * hit.y + matrix.f) / scale;
    const direction = Math.sign(hit.vx) || (hit.side ? -1 : 1);
    const offset = power ? 92 : 76;
    const behind = hitX - direction * offset;
    const alongside = behind < 63 || behind > width - 63 ? hitX + direction * offset : behind;
    const x = limit(alongside, 63, width - 63);
    const y = limit(hitY - 25, safeTop / scale + 23, height - 51);
    const entry = reduced ? 1 : Math.min(1, age / 58);
    const fade = reduced ? 1 : Math.min(1, (420 - age) / 115);
    const color = team[hit.side];

    c.save();
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.translate(x - (power ? direction * 10 : 0) * (1 - entry), y + (power ? 0 : 8) * (1 - entry));
    if (power) c.rotate(-direction * .11);
    c.scale(.88 + .12 * entry, .88 + .12 * entry);
    c.globalAlpha = fade;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.strokeStyle = ink;
    if (power) {
      path("M-55 8L54 4 35 14 -52 17 -43 14 -58 14Z", color, ink, 2.4);
      c.font = "italic 1000 29px system-ui";
      c.fillStyle = cream;
      c.lineWidth = 4;
      c.strokeText("POWER", 0, -4);
      c.fillText("POWER", 0, -4);
      if (hit.type === "perfect") {
        c.font = "900 10px system-ui";
        c.lineWidth = 2.7;
        c.fillStyle = "#ffdc63";
        const detail = "PERFECT";
        c.strokeText(detail, 0, 23);
        c.fillText(detail, 0, 23);
      }
    } else {
      path("M-34 11Q-3 25 33 11Q16 23 -1 23Q-20 22 -34 11Z", color, ink, 2);
      c.font = "1000 27px system-ui";
      c.fillStyle = cream;
      c.lineWidth = 4;
      c.strokeText("SAVE", 0, -3);
      c.fillText("SAVE", 0, -3);
    }
    c.restore();
  }

  function drawSaveDust(hit, spread) {
    c.save();
    c.translate(limit(hit.impactX, 20, W - 20), T.floor);
    c.globalAlpha = 1 - spread;
    c.scale(1 + spread * .38, 1);
    if (court === "city") {
      path("M-18 1l15 -7 9 1 13 5 -20 3Z", surface.dust, surface.ink, 1.4);
      path("M-22 -4l7 -3m33 2l6 -3", null, surface.light, 2);
    } else {
      path("M-19 2Q-13 -5 -7 -3Q-3 -11 4 -6Q13 -9 20 1Q6 6 -19 2Z", surface.dust, surface.ink, 1.4);
      for (let i = 0; i < 5; i++) {
        oval(-15 + i * 8, -5 - (i % 3) * 3 - spread * 9, 2.5, 1.7, surface.light);
      }
    }
    c.restore();
  }
  const surface = {
    beach: { dust: "#e7be80", ink: "#9c6b38", light: "#fff2ca" },
    moon: { dust: "#bdb8dd", ink: "#625e86", light: "#eeeaff" },
    rain: { dust: "#a5d2c6", ink: "#315855", light: "#e4fff3" },
    roof: { dust: "#94c7dc", ink: "#344966", light: "#e1fbff" },
    city: { dust: "#e3b8a6", ink: "#674957", light: "#fff0df" },
  }[court];

  function drawLanding(event, age, side, reduced) {
    const duration = reduced ? 320 : 440;
    if (age < 0 || age >= duration) return;
    const t = reduced ? 0 : age / duration;
    const spread = Math.sin(t * Math.PI / 2);

    c.save();
    c.beginPath();
    c.rect(0, T.floor - 50, W, 65);
    c.clip();
    c.translate(event.x, event.y);
    c.globalAlpha = 1 - t;
    c.scale(1 + spread * .38, 1);
    const scuff = "M-37 2Q-24 -3 -17 -3L-12 -11 -5 -6 1 -17 8 -6 17 -12 23 -4Q29 -3 37 1Q19 6 1 5T-37 2Z";
    path(scuff, surface.dust, surface.ink, 2);
    path("M-15 1Q-3 4 16 0", null, team[side], 3);
    path("M-30 3Q-12 12 19 7M-27 -3Q-21 -7 -16 -7M22 -6L32 -5", null, surface.light, 2.5);
    c.restore();

    if (reduced) return;
    c.save();
    c.beginPath();
    c.rect(0, T.floor - 50, W, 65);
    c.clip();
    c.translate(event.x, event.y);
    c.globalAlpha = 1 - t;
    for (const direction of [-1, 1]) {
      c.save();
      c.scale(direction, 1);
      c.translate(24 + spread * 45, 0);
      path("M0 5Q24 2 36 -2M8 8Q18 8 25 5", null, surface.ink, 2);
      for (let i = 0; i < 6; i++) {
        const x = i * 5 + spread * i * 3;
        const y = -4 - (i * 7 % 17) * Math.sin(.5 + t * Math.PI * .85);
        if (court === "city") {
          c.save();
          c.translate(x,y);
          path("M-3 2L3 -2 7 -1 2 2Z", i % 2 ? surface.light : surface.ink);
          c.restore();
        } else {
          oval(x, y, 2 + i % 3, 1 + i % 2, i % 2 ? surface.light : surface.ink);
        }
      }
      c.restore();
    }
    c.restore();
  }
  function drawLesson(g, lesson) {
    const { index, state, target, elapsed } = lesson;
    const t = g.prefs.motion ? 0 : g.engine.timing.timestamp / 1000;
    const pulse = Math.sin(t * 5);
    const ok = state === "success" || state === "done";
    const powerLesson = index >= 5 && !ok;
    const color = ok || ((powerLesson || lesson.touch) && lesson.hitNow) ? "#83ffad" : "#ffe778";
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
      c.fillText(now ? "NOW" : "WAIT", 118, 6);
    }
    if (index < 2 && !ok) {
      c.translate(0,-57 + 5*pulse);
      path("M-17 -7L0 6 17 -7V4L0 17 -17 4Z",color);
    }
    if (ok && !g.prefs.motion) {
      const progress = Math.min(1,elapsed/900);
      c.globalAlpha = 1-progress;
      for (let i=0;i<18;i++) {
        c.rotate(Math.PI/9);
        rect(35+progress*(i%2 ? 56 : 100),-3,11,6,i%3 ? "#fff7b3" : "#ff9867");
      }
    }
    c.restore();
  }
  let lastGame, lastPoseTime, lastBlend;
  function draw(g, tutorial, scoreboardReveal = 0, blend = 1) {
    const scale = Math.min(2, devicePixelRatio || 1),
      w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c = canvas.getContext("2d");
    const now = g.engine.timing.timestamp;
    // Some lessons intentionally skip simulation steps. Hold the latest drawn pose until the next step.
    if (lastGame === g && lastPoseTime === now) blend = Math.max(blend, lastBlend);
    lastGame = g;
    lastPoseTime = now;
    lastBlend = blend;
    const reduced = g.prefs.motion;
    const shake = !reduced && g.prefs.shake && g.mode !== "demo" && isPower(g.hit) && now-g.hit.time < 105;
    // Reserve the HUD in screen pixels, including at the apex of a long lob.
    const touchLayout = canvas.parentElement.classList.contains("touch-match");
    const hudTop = tutorial ? touchLayout ? 108 : 154 : 71;
    const safeTop = Math.max(hudTop * scale, h * .115, (67 + 30 * scoreboardReveal) * scale);
    const zoom = Math.min(w / W, (h-safeTop) / Math.max(1,H-g.ball.position.y+28));
    const left = (w - W * zoom) / 2;
    const top = h - H * zoom;
    c.setTransform(1, 0, 0, 1, 0, 0);
    rect(0, 0, w, h, { beach: "#75d8ec", moon: "#131b38", city: "#736aa4", roof: "#111931", rain: "#294b60" }[court]);
    if (left > 0 && (court === "rain" || court === "roof")) {
      for (const seam of [left, w]) {
        c.save();
        c.translate(seam, top);
        c.scale(-1, 1);
        c.drawImage(bg, 0, 0, bg.width, 600, 0, 0, left, 300 * zoom);
        c.restore();
      }
      rect(0, top + 300 * zoom, w, 180 * zoom, court === "rain" ? "#557b75" : "#3c5774");
    } else if (left > 0 && !moonEdges) c.drawImage(bg, 0, top, w, H * zoom);
    c.setTransform(zoom, 0, 0, zoom, left, top);
    if (shake) c.translate(Math.sin(now*.1)*3, Math.cos(now*.15)*2);
    if (moonEdges) {
      const margin = left / zoom + 4;
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(moonEdges, 0, 0, 1, moonEdges.height, -margin, 0, margin + 2, H);
      c.drawImage(moonEdges, 1, 0, 1, moonEdges.height, W - 2, 0, margin + 2, H);
      c.restore();
    }
    c.drawImage(bg, 0, 0, W, H);
    if (!reduced && court === "rain") {
      c.strokeStyle = "#d4f7ff46";
      c.lineWidth = 1.2;
      c.beginPath();
      for (let i = 0; i < 30; i++) {
        const x = 18 + (i * 151) % 1160;
        const y = ((now * (.36 + i % 3 * .06) + i * 71) % 420) - 25;
        if (Math.abs(x - g.ball.position.x) < 110) continue;
        c.moveTo(x,y);
        c.lineTo(x-5,y+19);
      }
      c.stroke();
    }
    if (!reduced && court !== "rain") for (let i=0;i<12;i++) {
      const t = now/800+i*4;
      const x = 60+i*96;
      if (court === "beach") oval(x+8*Math.sin(t),240+i%4*12,12,1,"#fff9dd99");
      else if (court === "moon") oval(x,42+i*37%155,1+Math.sin(t),1+Math.sin(t),"#fffde5");
      else if (court === "roof") oval(x, 244 + i % 4 * 8, 1.6, 1.6, Math.sin(t) > .4 ? "#f9c583" : "#7c81a0");
      else rect(x,275+i%4*9,4,3,Math.sin(t)>.4 ? "#ffd289" : "#ffd28955");
    }
    if (g.reflective) {
      if (court === "rain" || court === "roof") rect(600, 350, 600, T.floor - 350, "#82cbc94a");
      else path("M600 373H1090L1200 433H600Z", "#82cbc94a", "#fff7dc", 2);
      path("M697 389h60m75 21h89m81 -24h36", null, "#ffffff86", 2);
    }
    if (g.landing) drawLanding(g.landing, now - g.landing.time, g.server, reduced);
    if (g.mode !== "demo" && !tutorial && (g.phase === "serve" || g.phase === "live")) {
      const height = Math.max(0, T.floor - g.ball.position.y - g.ball.circleRadius);
      const depth = Math.min(1, height / 350);
      c.save();
      c.globalAlpha = .16 - depth * .095;
      oval(g.ball.position.x, T.floor + 2, 19 - depth * 7, 3, "#102b39");
      c.restore();
    }
    if (g.mode !== "demo" && !g.landing) drawContact(g, now, reduced);
    drawNet();
    const playing = g.phase === "live" || g.phase === "serve";
    if (playing && g.pickup) {
      const sway = reduced ? 0 : Math.sin(g.engine.timing.timestamp / 370);
      c.save();
      c.globalAlpha = Math.max(.5, Math.min(1, g.pickup.remainingMs / T.pickupFadeMs));
      badge(g.pickup.type, g.pickup.x, g.pickup.y + 1.8 * sway, 1, 0.06 * sway);
      c.restore();
    }
    c.save();
    if (g.mode === "demo") c.globalAlpha = .26;
    g.players.forEach(p => {
      if (g.mode === "demo" && !p.i) {
        // Keep the small demo athlete from showing through the foreground portrait.
        c.globalAlpha = .26 * Math.min(1, Math.abs(p.torso.position.x - 305) / 130);
      }
      if (g.mode === "demo") person(p, true, false, undefined, blend);
      else {
        if (playing) drawPowerFlame(p, g.hit, now, reduced);
        drawAthlete(p, now, reduced, playing, blend);
      }
      if (g.mode === "demo") c.globalAlpha = .26;
      if (g.phase === "live" && !tutorial && g.mode !== "demo") {
        const cueY = Math.min(455, H - 32 * scale / zoom);
        playerCues(p, cueY, g.mode === "local");

      }
    });
    c.restore();
    if (g.mode !== "demo" && !g.landing) drawContactCallout(g, now, reduced, scale, w, h, safeTop);
    if (tutorial && tutorial.state !== "done") drawLesson(g, tutorial.opening ?? tutorial);
    if (g.phase !== "feed" && (!tutorial || tutorial.opening || tutorial.index >= 3 || (tutorial.touch && tutorial.index === 2))) {
      c.save();
      if (g.mode === "demo") c.globalAlpha = .3;
      drawBall(g.ball.position.x, g.ball.position.y, g.ball.angle, g.ballSkin);
      c.restore();
    }

  }
  function drawBall(x, y, angle, skin) {
    paintBall(c, x, y, 22, angle - .4, skin);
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
  draw.hero = (target, kit) => {
    const previous = c;
    c = target.getContext("2d");
    c.save();
    c.clearRect(0,0,940,600);
    c.scale(2,2);
    oval(228,276,85,10,"#18394733");
    path("M63 192L164 137 97 185ZM81 218L166 167 143 193ZM138 248L181 207 171 230Z","#fff4d6");
    path("M292 82L320 11 324 52 375 17 350 67 418 53 358 98 389 114 318 121Z","#ffd34e","#153847",3);
    athlete(kit,220,154,2.4,"spike");

    c.translate(338,65);
    c.scale(1.92,1.92);
    drawBall(0,0,.8);
    c.restore();
    c = previous;
  };
  draw.celebrate = (target, kit, trophy, side) => {
    const previous = c;
    c = target.getContext("2d");
    c.save();
    c.scale(target.height / 120, target.height / 120);
    const margin = (120 * target.width / target.height - 120) / 2;
    c.translate(margin, 0);
    const light = trophy?.light ?? (side ? "#a4e1f2" : "#ffc181");
    const shade = trophy?.shade ?? (side ? "#70c6e6" : "#f2a05d");
    rect(-margin, 0, 120 + 2 * margin, 120, light);
    path("M-18 21L60 70 -18 54ZM138 4L57 65 138 44ZM138 89L56 67 138 112ZM-18 113L59 70 22 120Z",shade);
    oval(53,69,43,43,"#fff5d4");
    path("M15 35l2 -7 3 7 7 2 -7 3 -3 7 -2 -7 -7 -3ZM100 60l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2Z","#fff5d4");
    oval(trophy ? 42 : 60,113,28,3,"#203d3833");
    athlete(kit,trophy ? 42 : 60,58,.98,"block");
    if (trophy) {
      path("M78 25H68Q69 45 83 45M106 25H116Q115 45 101 45",null,trophy.edge,4);
      path("M76 20H108Q108 48 95 51V61H104V67H80V61H89V51Q76 48 76 20Z",trophy.fill,trophy.edge,2);
      path("M81 24H103M83 28L85 39",null,"#fff6dd",3);
      if (trophy.name === "Diamond") path("M92 29L99 38 92 48 85 38Z", "#eaffff", trophy.edge, 1.3);
    }
    c.restore();
    c = previous;
  };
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
    poster.height = 400;
    poster.setAttribute("aria-hidden", "true");
    const previous = c;
    c = poster.getContext("2d");
    c.scale(2, 2);
    c.translate(0, -70);
    c.scale(1, .85);
    const sky = c.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, {classic:"#e78b63", training:"#67bbc2", endless:"#3b8196", tournament:"#7975a9"}[mode]);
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
    } else if (mode === "endless") {
      oval(114,303,44,6,"#b9936366");
      athlete(kits[0],108,201,1.6,"block");
      path("M145 178Q193 108 252 153M165 193Q207 142 234 158",null,"#fff4d1",3);
      rect(215,218,6,87,"#876a53");
      rect(211,215,14,6,"#fff5cf");
      drawBall(254,151,.85);
    } else if (mode === "training") {
      oval(132,306,57,7,"#b9936366");
      athlete(kits[0],125,211,1.76,"hold");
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
  draw.icon = (type, className) => {
    const target = document.createElement("canvas");
    target.width = target.height = 64;
    target.className = className;
    target.setAttribute("aria-hidden", "true");
    const previous = c;
    c = target.getContext("2d");
    if (Object.hasOwn(badges, type)) badge(type, 32, 32, .96);
    else {
      c.translate(32, 32);
      c.lineJoin = c.lineCap = "round";
      if (type === "magnet") {
        path("M-19 -15H-8V1Q-8 9 0 9Q8 9 8 1V-15H19V1Q19 21 0 21Q-19 21 -19 1Z", "#f38264", ink, 3);
        path("M-19 -15H-8V-6H-19Z M8 -15H19V-6H8Z", "#fff0cb", ink, 2.5);
        path("M-10 -22l4 -5M10 -22l-4 -5", null, ink, 2.5);
      } else if (type === "spring") {
        path("M-20 6L0 -12L20 6L13 13L0 2L-13 13Z M-20 -9L0 -27L20 -9L13 -2L0 -13L-13 -2Z", "#8cd5ea", ink, 3);
        path("M-13 21H13", null, ink, 3);
      } else {
        oval(0, -4, 18, 18, "#9cabc9");
        c.strokeStyle = ink;
        c.lineWidth = 3;
        c.stroke();
        path("M-16 -9Q0 -18 13 -4M4 -21Q-7 -10 -5 11M-5 5Q6 4 15 4", null, ink, 2);
        path("M0 13v14m-7 -7 7 7 7 -7", null, ink, 3);
      }
    }
    c = previous;
    return target;
  };
  draw.portrait = (canvas, kit, hero = false, side = 0, headshot = false) => {
    const previous = c;
    c = canvas.getContext("2d");
    c.save();
    c.scale(canvas.width / 100, canvas.height / 100);
    if (headshot) {
      c.translate(50, 87);
      c.scale(1.8, 1.8);
    } else if (hero) {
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
