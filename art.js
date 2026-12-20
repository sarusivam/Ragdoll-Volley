import { T } from "./physics.js";
const W = 1200,
  H = 480;
const sideMargin = 720;
const sceneryWidth = W + 2 * sideMargin;
const sceneryScale = 1.5;
const courtOutline = "M0 433L110 372H1090L1200 433Z";
const canvasSizes = new WeakMap();
const starTileWidth = 400, starTileHeight = 269, starPadding = 2;
const starTiles = new Map();

function moonStarTile(column, row) {
  const key = column + "," + row;
  if (starTiles.has(key)) return starTiles.get(key);
  const tile = document.createElement("canvas");
  tile.width = (starTileWidth + 2 * starPadding) * sceneryScale;
  tile.height = Math.ceil((starTileHeight + 2 * starPadding) * sceneryScale);
  const pen = tile.getContext("2d");
  pen.scale(sceneryScale, sceneryScale);
  pen.fillStyle = "#e0dff0";
  let seed = Math.imul(column, 73856093) ^ Math.imul(row, 19349663) ^ 47;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 58; i++) {
    const radius = .45 + random() * 1.05;
    pen.beginPath();
    pen.arc(starPadding + random() * starTileWidth, starPadding + random() * starTileHeight,
      radius, 0, Math.PI * 2);
    pen.fill();
  }
  if (starTiles.size >= 96) starTiles.delete(starTiles.keys().next().value);
  starTiles.set(key, tile);
  return tile;
}

export function renderer(canvas, court = "beach") {
  const bg = document.createElement("canvas");
  bg.width = sceneryWidth * sceneryScale;
  bg.height = H * sceneryScale;
  let c = bg.getContext("2d");
  function raster(width, height, paint) {
    const layer = document.createElement("canvas");
    layer.width = width * 3;
    layer.height = height * 3;
    const previous = c;
    c = layer.getContext("2d");
    c.scale(3, 3);
    paint();
    c = previous;
    return layer;
  }
  c.scale(sceneryScale, sceneryScale);
  c.translate(sideMargin, 0);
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
  function drawMoonSky(left, top, right, bottom) {
    const dusk = c.createLinearGradient(0, 0, 0, 330);
    dusk.addColorStop(0, "#131b38");
    dusk.addColorStop(1, "#525080");
    rect(left, top, right - left, bottom - top, dusk);
    // Sample the same world-space tiles as the camera reveals new sky.
    for (let row = Math.floor((top - starPadding) / starTileHeight);
      row <= Math.floor(Math.min(bottom + starPadding, 330) / starTileHeight); row++) {
      for (let column = Math.floor((left - starPadding) / starTileWidth);
        column <= Math.floor((right + starPadding) / starTileWidth); column++) {
        const tile = moonStarTile(column, row);
        c.drawImage(tile, column * starTileWidth - starPadding, row * starTileHeight - starPadding,
          tile.width / sceneryScale, tile.height / sceneryScale);
      }
    }
  }
  const horizonBand = (y, height, color) => rect(-sideMargin, y, sceneryWidth, height, color);
  const terrain = (left, contour, right, bottom, color) => {
    path(`M${-sideMargin} ${left + 12}Q-260 ${left + 12} 0 ${left}${contour}
      Q${W + 240} ${right + 14} ${W + sideMargin} ${right + 8}V${bottom}H${-sideMargin}Z`, color);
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
  const forestTiles = new Map();
  function drawRainforestSides(left, right) {
    const width = 480, top = -120, bottom = 303;
    for (let column = Math.floor(left / width); column <= Math.floor(right / width); column++) {
      const start = column * width;
      const end = start + width;
      if (start >= 80 && end <= W - 80) continue;
      let tile = forestTiles.get(column);
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = width * sceneryScale;
        tile.height = Math.round((bottom - top) * sceneryScale);
        const target = c;
        const previousSeed = seed;
        c = tile.getContext("2d");
        c.scale(sceneryScale, sceneryScale);
        c.translate(-start, -top);
        for (const [row, spacing, offset, minimum, range, distant] of [
          [0, 97, 20, .58, .48, true],
          [1, 153, 94, .89, .52, false],
        ]) {
          for (let i = Math.floor((start - offset - 185) / spacing);
            i <= Math.ceil((end - offset + 185) / spacing); i++) {
            seed = Math.imul(i, 73856093) ^ Math.imul(row + 1, 19349663);
            const x = i * spacing + offset + (rnd() - .5) * 48;
            if (x > -70 && x < W + 70) continue;
            rainforestTree(x, 300 + rnd() * 16, minimum + rnd() * range, distant);
          }
        }
        seed = previousSeed;
        c = target;
        if (forestTiles.size >= 24) forestTiles.delete(forestTiles.keys().next().value);
        forestTiles.set(column, tile);
      }
      c.drawImage(tile, start, top, width, bottom - top);
    }
  }
  if (court === "beach") {
  const sky = c.createLinearGradient(0, 0, 0, 262);
  sky.addColorStop(0, "#75d8ec");
  sky.addColorStop(1, "#fff1c5");
  horizonBand(0, H, sky);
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
  terrain(224, "Q67 205 126 215Q196 182 235 190Q285 167 327 192Q379 204 412 220Q475 218 489 227H1200", 227, 232, "#9ac6ab");
  path(
    `M797 223Q857 211 894 214Q935 186 962 199Q999 165 1028 177Q1071 188 1096 204Q1157 193 1200 203Q1430 173 ${W + sideMargin} 215V232H797Z`,
    "#accbb0",
  );
  horizonBand(225, 91, "#32b7c2");
  horizonBand(226, 4, "#a3dacb");
  for (let i = 0; i < 130; i++) {
    const x = rnd() * W,
      y = 231 + rnd() * 76;
    path("M" + x + " " + y + "q15 -2 34 0q-18 2 -34 0", "#b7e1cf");
  }
  terrain(286, "Q148 300 266 291T556 294T846 291T1200 285", 285, H, "#fbefd0");
  terrain(298, "Q150 309 284 301T575 305T850 300T1200 297", 297, H, "#edd29c");
  terrain(357, "Q280 329 550 346T1200 332", 332, H, "#f3dbaa");
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * W,
      y = 310 + rnd() * 170;
    oval(x, y, 1 + rnd() * 1.4, 0.7, "#d9bc88");
  }
  const sandSeed = seed;
  for (const edge of [-sideMargin, W]) {
    for (let i = 0; i < 48; i++) {
      const x = edge + rnd() * (sideMargin - 34);
      const y = 232 + rnd() * 50;
      path(`M${x} ${y}q15 -2 34 0q-18 2 -34 0`, "#b7e1cf");
    }
    for (let i = 0; i < 760; i++) {
      oval(edge + 3 + rnd() * (sideMargin - 6), 310 + rnd() * 170, 1 + rnd() * 1.4, 0.7, "#d9bc88");
    }
  }
  seed = sandSeed;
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
    horizonBand(0, H, sky);
    terrain(154, "Q102 100 222 178T427 167Q564 85 693 160T941 146Q1100 92 1200 151", 151, 315, "#426b6c");
    terrain(202, "Q120 129 240 206T463 208T752 196T1010 196Q1110 137 1200 185", 185, 327, "#315b59");
    for (let i = 0; i < 15; i++) {
      rainforestTree(i * 85 + rnd() * 29 - 22, 307, .51 + rnd() * .43, true);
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
    horizonBand(303, 177, "#557b75");
    horizonBand(439, H - 439, "#48665d");
    path(courtOutline, "#758f82");
    for (let i=0;i<65;i++) {
      const x=rnd()*W, y=309+rnd()*161;
      oval(x,y,5+rnd()*23,1+rnd(),"#b5d2c843");
    }
  } else if (court === "roof") {
    const dusk = c.createLinearGradient(0, 0, 0, 330);
    dusk.addColorStop(0, "#111931");
    dusk.addColorStop(1, "#62466a");
    horizonBand(0, H, dusk);
    for (let i = 0; i < 40; i++) oval(rnd()*W, rnd()*170, 1.3, 1.3, "#aaaed2");
    for (let i = 0; i < 52; i++) {
      const column = i < 38 ? i : i - 52;
      const x = column * 52 - 10, top = 108 + rnd() * 154;
      rect(x, top, 46, 328 - top, i % 2 ? "#182743" : "#253552");
      rect(x + 6, top - 8, 27, 8, "#26334e");
      for (let y = top + 8; y < 302; y += 15) {
        for (let col = 0; col < 3; col++) {
          const windowX = x + 6 + col * 13;
          const lit = rnd() < .32;
          rect(windowX, y, 9, 10, "#141d32");
          rect(windowX + 1, y + 1, 7, 8, lit ? "#ffd18a" : "#68788e");
          rect(windowX + 1, y + 6, 7, 3, lit ? "#c58760" : "#4b5a72");
        }
      }
    }
    for (const x of [120, 1080]) {
      path(`M${x-22} 118L${x+24} 118L${x+180} 392L${x-140} 392Z`, "#fff0b718");
      rect(x-3, 110, 6, 217, "#101d32");
      rect(x-27, 101, 54, 17, "#aab6ca");
      for(let i=0;i<4;i++) rect(x-22+i*12,104,9,9,"#fff1c1");
    }
    horizonBand(302, 34, "#32455e");
    for(let x=-sideMargin;x<W+sideMargin;x+=36) rect(x, 282, 3, 31, "#8294b0");
    horizonBand(286, 3, "#8294b0");
    horizonBand(325, 155, "#3c5774");
    horizonBand(439, H - 439, "#33415c");
    path(courtOutline, "#466e82");
  } else if (court === "moon") {
    c.save();
    c.translate(935,94);
    oval(0,0,49,49,"#81a9cd");
    c.beginPath(); c.arc(0,0,47,0,Math.PI*2); c.clip();
    rect(-47,-47,94,94,"#5481ac");
    path("M-49 -24Q-30 -42 -9 -34L2 -25 -11 -20 -6 -13 -22 -8 -26 3 -36 -1Z M-16 5l16 3 10 9 -14 23 -8 -14Z M18 -40l24 8 14 21 -16 5 -7 -10 -17 -1 -6 -12Z","#91bdaf");
    path("M-53 -10q30 -15 55 -7t51 -5 M-46 19q26 -12 48 -8t42 -7",null,"#c8dce0",3);
    path("M9 -52Q44 -10 7 51Q74 47 60 -38Z","#27365d66");
    c.restore();
    terrain(258, "C128 256 163 228 294 233S474 266 601 255S755 225 881 234S1070 258 1200 247", 247, 380, "#62637e");
    terrain(282, "C112 271 187 249 313 262S491 289 636 275S818 252 934 264S1096 281 1200 274", 274, H, "#888596");
    const dust = c.createLinearGradient(0, 296, 0, H);
    dust.addColorStop(0, "#aaa6af");
    dust.addColorStop(1, "#bdb9c0");
    terrain(316, "C171 307 291 291 433 304S652 326 809 310S1020 293 1200 307", 307, H, dust);

    const craterRim = new Path2D("M-1 .05C-.98 -.47 -.64 -.91 -.18 -.98C.2 -1.02 .62 -.83 .86 -.54C1.04 -.33 1.07 .02 .94 .34C.82 .64 .49 .94 .07 .99C-.37 .99 -.75 .85 -.91 .52C-.99 .36 -1.03 .17 -1 .05Z");
    function crater(x, y, radius) {
      c.save();
      c.translate(x, y);
      c.scale(radius, radius * (.18 + .09 * (y - 325) / 155));
      c.rotate((rnd() - .5) * .75);
      c.globalAlpha = .58 + rnd() * .24;
      oval(.13, .18, 1.18, 1.06, "#827d8e55");
      const rim = c.createLinearGradient(-.85, -.9, .9, .88);
      rim.addColorStop(0, "#d9d4d8");
      rim.addColorStop(.54, "#b9b2be");
      rim.addColorStop(1, "#797386");
      c.fillStyle = rim;
      c.fill(craterRim);
      c.scale(.79, .72);
      const bowl = c.createLinearGradient(-.65, -.8, .62, .83);
      bowl.addColorStop(0, "#5d576e");
      bowl.addColorStop(.48, "#8e8799");
      bowl.addColorStop(1, "#c1bac5");
      c.fillStyle = bowl;
      c.fill(craterRim);
      c.restore();
    }
    for (const [x, y, radius] of [[-85, 375, 58], [31, 341, 36], [168, 455, 51],
      [294, 354, 29], [779, 450, 43], [1023, 337, 45], [1147, 393, 34], [1303, 355, 62]]) {
      crater(x, y, radius);
    }
    // A small lander sits beyond the court boundary.
    c.save(); c.translate(105,272);
    path("M-14 -12l-12 15m38 -15l12 15m-54 0h10m39 0h10",null,"#58586a",2.5);
    path("M-16 -17l6 -8H9l7 8v10h-32Z","#d4b57d","#696774",1.5);
    rect(-7,-22,12,7,"#596e86"); path("M9 -24l4 -13m-4 2l8 -2",null,"#bdbbc9",2);
    c.restore();
    for (let i = 0; i < 105; i++) {
      const x = -sideMargin + rnd() * sceneryWidth, y = 329 + rnd() * 151;
      crater(x, y, 3 + rnd() ** 2 * (x < 0 || x > W ? 27 : 16));
    }
    for (let i = 0; i < 520; i++) {
      const x = -sideMargin + rnd() * sceneryWidth, y = 326 + rnd() * 154;
      oval(x, y, .5 + rnd() * 2.1, .35 + rnd() * .4, i % 3 ? "#766e8438" : "#eee9ec68");
    }
  } else {
    const sunset=c.createLinearGradient(0,0,0,315);
    sunset.addColorStop(0,"#736aa4"); sunset.addColorStop(.65,"#ff9379"); sunset.addColorStop(1,"#f1cfac");
    horizonBand(0, H, sunset); oval(275,146,35,35,"#ffe3ae");
    for(const [baseline,fill,min,max] of [[272,"#ab98a4",23,87],[306,"#807e94",31,127],[333,"#555f77",43,130]]){
      const drawBuildings = (start, end) => {
        for(let x=start;x<end;){
          const width=24+rnd()*43,height=min+rnd()*(max-min),y=baseline-height;
          rect(x,y,width,height,fill);
          if(rnd()<.45) {rect(x+width*.27,y-7,width*.46,7,fill);rect(x+width*.52,y-14,1,8,fill);}
          if(baseline>272) for(let wy=y+8;wy<baseline-4;wy+=10)
            for(let wx=x+5;wx<x+width-4;wx+=9) if(rnd()<.28) rect(wx,wy,4,2.7,"#f5d2a485");
          x+=width+3+rnd()*7;
        }
      };
      drawBuildings(-15, W);
      const skylineSeed = seed;
      drawBuildings(-sideMargin - 15, -60);
      drawBuildings(W + 14, W + sideMargin);
      seed = skylineSeed;
    }
    horizonBand(318, 162, "#6f7c89");
    horizonBand(326, H - 326, "#839299");
    // Roof coping and wire fence silhouette against the skyline.
    for(let x=-Math.ceil(sideMargin/76)*76;x<=W+sideMargin;x+=76)rect(x,278,3,43,"#526374");
    for(let x=-sideMargin-42;x<W+sideMargin;x+=15){
      path(`M${x} 279l41 39m-41 0l41 -39`,null,"#65738180",.9);
    }
    horizonBand(277, 3, "#586779");horizonBand(317, 6, "#b0aba7");
    path(courtOutline, "#678a8f");
    for(let i=0;i<370;i++)oval(rnd()*W,332+rnd()*148,1.2,.6,"#71858d");
  }
  path(courtOutline, null, "#fff7d9", 3);
  path("M600 373L600 433", null, "#fff7d9", 2);
  // Cache repeated court and player paths after the one-time scenery pass.
  paths = new Map();
  const net = raster(16, T.floor - T.netTop + 4, () => {
    c.translate(-592, 2 - T.netTop);
    rect(594, T.netTop, 12, T.floor - T.netTop, "#907b54");
    for (let y = T.netTop + 4; y < 416; y += 9) {
      path("M595 " + y + "l10 7m-10 0l10 -7", null, "#e6cf9b", 1.3);
    }
    rect(594, T.netTop, 12, 5, "#fff3c9");
    rect(594, 302, 3, 119, "#695f45");
    rect(602, 296, 3, 124, "#786b49");
  });
  const drawNet = () => c.drawImage(net, 592, T.netTop - 2, 16, T.floor - T.netTop + 4);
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
  function person(p, shadow = true, showCharge = true) {
    const warm = !p.i,
      shirt = p.kit?.shirt ?? (warm ? "#ec7650" : "#369e9c"),
      shorts = p.kit?.shorts ?? (warm ? "#894b41" : "#265f67"),
      skin = p.kit?.skin ?? (warm ? "#ce8760" : "#a86a4d"),
      hair = p.kit?.hair ?? (warm ? "#553d30" : "#3c3831"),
      edge = "#153847",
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
    if (shadow) oval(p.torso.position.x, 424, 32, 4, "#19354242");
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
      path(p.dive || (showCharge && p.charge) ? "M4 -5l7 3M5 8h6" : "M4 6q3 5 8 0", null, edge, 1.5);
      if (p.torso.velocity?.y < -5) oval(6,7,2.4,2.8,edge);
      if (p.torso.velocity && Math.abs(p.torso.velocity.x) > 3) path("M-13 -7l-12 -2 2 4Z",shirt,edge,1);
      if (p.dive) path("M-15 -7l-13 -6 3 6 -3 4Z", shirt, edge, 1.2);
    });
    c.shadowBlur = 0;
  }
  const badges = {
    growth: { color: "#ffc17d", glow: "#ed9239" },
    jump: { color: "#95dce7", glow: "#50cbe3" },
    speed: { color: "#ff9e93", glow: "#ff776e" },
    power: { color: "#edc29c", glow: "#dc9d62" },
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
  const pickupStickers = new Map();
  const pickupGlows = new Map();
  function drawSticker(type, x, y, size, tilt = 0) {
    if (!pickupStickers.has(type)) {
      pickupStickers.set(type, raster(64, 64, () => badge(type, 32, 32, 1)));
    }
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.drawImage(pickupStickers.get(type), -32 * size, -32 * size, 64 * size, 64 * size);
    c.restore();
  }
  function drawPickupGlow(type, x, y) {
    if (!pickupGlows.has(type)) {
      pickupGlows.set(type, raster(84, 84, () => {
        const glow = badges[type].glow;
        const halo = c.createRadialGradient(42, 42, 12, 42, 42, 42);
        halo.addColorStop(0, glow + "df");
        halo.addColorStop(.40, glow + "b0");
        halo.addColorStop(.66, glow + "72");
        halo.addColorStop(.85, glow + "26");
        halo.addColorStop(1, glow + "00");
        rect(0, 0, 84, 84, halo);
      }));
    }
    c.drawImage(pickupGlows.get(type), x - 42, y - 42, 84, 84);
  }
  const team = ["#ff792e", "#329dff"];
  function playerJerseyColor(game, side) {
    const shirt = game.players[side]?.kit?.shirt;
    return /^#[0-9a-f]{6}$/i.test(shirt) ? shirt : team[side];
  }
  function playerCues(p, y) {
    const effects = [];
    if (p.growthMs > 0) effects.push(["growth", p.growthMs]);
    if (p.airJump) effects.push(["jump"]);
    if (p.speedMs > 0) effects.push(["speed", p.speedMs]);
    if (p.powerBoost) effects.push(["power"]);

    const width = 35 + effects.length * 43;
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
    rect(3, 6, 2, 17, team[p.i]);
    path("M14 6l-6 9h5l-2 7 9-11h-5l3-5Z", p.cool && !p.charge ? "#a9bdc5" : "#ffdc49");
    rect(21, 8, 8, 13, "#596c79");
    const ready = Math.max(0, 1 - p.cool / T.cooldown);
    rect(21, 21 - 13 * ready, 8, 13 * ready, p.charge ? "#ffdc49" : team[p.i]);

    effects.forEach(([type, remaining], i) => {
      const left = 35 + i * 43;
      rect(left, 5, 1, 19, "#ffffff40");
      drawSticker(type, left + (remaining ? 20 : 14), 12, .42);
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
  const ink = "#102b39", cream = "#fff3d6";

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
    const jerseyColor = playerJerseyColor(g, hit.side);
    const rgb = Number.parseInt(jerseyColor.slice(1), 16);
    const brightness = .2126 * (rgb >> 16) + .7152 * ((rgb >> 8) & 255) + .0722 * (rgb & 255);
    const outline = brightness < 100 ? "#f5ebce" : ink;
    c.save();
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.translate(x - (power ? direction * 10 : 0) * (1 - entry), y + (power ? 0 : 8) * (1 - entry));
    if (power) c.rotate(-direction * .11);
    c.scale(.88 + .12 * entry, .88 + .12 * entry);
    c.globalAlpha = fade;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    const underline = power ? "M-55 8L54 4 35 14 -52 17 -43 14 -58 14Z" : "M-34 11Q-3 25 33 11Q16 23 -1 23Q-20 22 -34 11Z";
    path(underline, jerseyColor, outline, power ? 2.4 : 2);
    c.strokeStyle = ink;
    if (power) {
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

  function drawLanding(event, age, color, reduced) {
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
    path(scuff, surface.dust);
    path(scuff, color + "b8", surface.ink, 2);
    path("M-15 1Q-3 4 16 0", null, color, 3);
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
      const cue = lesson.touch ? "TAP POWER" : "TAP SPACE";
      c.fillText(now ? cue : "WAIT", 118, 6);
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
  let drawnGame, drawnState;
  function draw(g, tutorial, scoreboardReveal = 0, reuseFrame = false) {
    if (!canvasSizes.has(canvas)) {
      const size = { width: canvas.clientWidth, height: canvas.clientHeight, painter: null };
      new ResizeObserver(([entry]) => {
        size.width = Math.round(entry.contentRect.width);
        size.height = Math.round(entry.contentRect.height);
      }).observe(canvas);
      canvasSizes.set(canvas, size);
    }
    const size = canvasSizes.get(canvas);
    const scale = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(size.width * scale), h = Math.round(size.height * scale);
    if (!w || !h) return;
    const now = g.engine.timing.timestamp;
    const reduced = g.prefs.motion;
    const state = reuseFrame && !tutorial &&
      [now, g.phase, w, h, scale, reduced, g.prefs.shake, scoreboardReveal].join("|");
    if (state && size.painter === draw && drawnGame === g && drawnState === state) return;
    size.painter = draw;
    drawnGame = g;
    drawnState = state;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c = canvas.getContext("2d");
    const shake = !reduced && g.prefs.shake && g.mode !== "demo" && isPower(g.hit) && now-g.hit.time < 105;
    // Reserve the HUD in screen pixels, including at the apex of a long lob.
    const touchLayout = canvas.parentElement.classList.contains("touch-match");
    const hudTop = touchLayout && tutorial ? 104 : 78;
    const safeTop = Math.max(hudTop * scale, h * .115, (76 + 36 * scoreboardReveal) * scale);
    const zoom = g.mode === "demo"
      ? Math.min(w / W, h / H)
      : Math.min(w / W, (h - safeTop) / Math.max(1, H - g.ball.position.y + 28));
    const left = (w - W * zoom) / 2;
    const top = h - H * zoom;
    c.setTransform(1, 0, 0, 1, 0, 0);
    rect(0, 0, w, h, { beach: "#75d8ec", moon: "#131b38", city: "#736aa4", roof: "#111931", rain: "#294b60" }[court]);
    c.setTransform(zoom, 0, 0, zoom, left, top);
    if (shake) c.translate(Math.sin(now*.1)*3, Math.cos(now*.15)*2);
    if (court === "moon") {
      const { e, f } = c.getTransform();
      drawMoonSky(-e / zoom, -f / zoom, (w - e) / zoom, (h - f) / zoom);
    }
    const visibleMargin = left / zoom + 4;
    // Beyond the painted panorama, continue only its outermost sky and ground colors.
    if (visibleMargin > sideMargin) {
      const extra = visibleMargin - sideMargin;
      c.drawImage(bg, 0, 0, 1, bg.height, -visibleMargin, 0, extra + 1, H);
      c.drawImage(bg, bg.width - 1, 0, 1, bg.height, W + sideMargin - 1, 0, extra + 1, H);
    }
    if (shake) {
      c.drawImage(bg, 0, bg.height - 1, bg.width, 1, -sideMargin, H - 1, sceneryWidth, 5);
    }
    c.drawImage(bg, -sideMargin, 0, sceneryWidth, H);
    if (court === "rain") {
      const { e } = c.getTransform();
      drawRainforestSides(-e / zoom, (w - e) / zoom);
    }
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
      path("M600 373H1090L1200 433H600Z", "#82cbc94a", "#fff7dc", 2);
      path("M697 389h60m75 21h89m81 -24h36", null, "#ffffff86", 2);
    }
    if (g.landing) drawLanding(g.landing, now - g.landing.time, playerJerseyColor(g, g.server), reduced);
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
      const { type, x, y, remainingMs } = g.pickup;
      const sway = reduced ? 0 : Math.sin(now / 370);
      const centerY = y + 1.8 * sway;
      c.save();
      c.globalAlpha = Math.max(.5, Math.min(1, remainingMs / T.pickupFadeMs));
      drawPickupGlow(type, x, centerY);
      drawSticker(type, x, centerY, 1, .06 * sway);
      c.restore();
    }
    c.save();
    if (g.mode === "demo") c.globalAlpha = .26;
    g.players.forEach(p => {
      if (g.mode === "demo" && !p.i) {
        // Keep the small demo athlete from showing through the foreground portrait.
        c.globalAlpha = .26 * Math.min(1, Math.abs(p.torso.position.x - 305) / 130);
      }
      if (playing && g.mode !== "demo") drawPowerFlame(p, g.hit, now, reduced);
      person(p, true, g.mode !== "demo");
      if (g.mode === "demo") c.globalAlpha = .26;
      if (g.phase === "live" && !tutorial && g.mode !== "demo") {
        const cueY = Math.min(455, H - 32 * scale / zoom);
        playerCues(p, cueY);

      }
    });
    c.restore();
    if (g.mode !== "demo" && !g.landing) drawContactCallout(g, now, reduced, scale, w, h, safeTop);
    if (tutorial && tutorial.state !== "done") drawLesson(g, tutorial.opening ?? tutorial);
    if (g.phase !== "feed" && (!tutorial || tutorial.opening || tutorial.index >= 3 || (tutorial.touch && tutorial.index === 2))) {
      c.save();
      if (g.mode === "demo") c.globalAlpha = .3;
      drawBall(g.ball.position.x, g.ball.position.y, g.ball.angle);
      c.restore();
    }

  }
  const ball = raster(48, 48, () => {
    c.translate(24, 24);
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
    c.strokeStyle = "#153847";
    c.lineWidth = 2.2;
    c.stroke();
  });
  function drawBall(x, y, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle - 0.4);
    c.drawImage(ball, -24, -24, 48, 48);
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
  const soloPalettes = {
    classic: ["#79cbd8", "#ffdfa6", "#6ca79e"],
    endless: ["#4489a6", "#c5ece1", "#499c9e"],
    training: ["#67bbc2", "#e1f4d0", "#65a99f"],
    tournament: ["#756aa4", "#f9c794", "#978aab"],
    season: ["#477c8c", "#ffe0a4", "#68958f"],
    chaos: ["#8263a2", "#ffd1a1", "#a789a7"],
    survival: ["#b06966", "#ffca83", "#b48984"],
  };
  draw.soloPoster = (mode, kits) => {
    const poster = document.createElement("canvas");
    poster.width = 600;
    poster.height = 400;
    poster.setAttribute("aria-hidden", "true");
    const previous = c;
    c = poster.getContext("2d");
    c.scale(2, 2);
    const [skyColor, light, hills] = soloPalettes[mode];
    const sky = c.createLinearGradient(0, 0, 0, 145);
    sky.addColorStop(0, skyColor);
    sky.addColorStop(1, light);
    rect(0, 0, 300, 200, sky);
    oval(232, 53, 31, 31, "#fff1be9c");
    path("M0 130Q48 101 103 123T205 121Q247 101 300 125V159H0Z", hills);
    path("M0 157Q68 145 147 156T300 148V200H0Z", "#f4d6a2");
    path("M-4 174L307 166M12 200L310 188", null, "#fff2cc", 2.5);

    const player = (kit, x, y, size, pose, side = 1) => {
      oval(x, 177, 26 * size, 4.5, "#8d6d4d40");
      athlete(kit, x, y, size, pose, side);
    };
    const post = (x, top) => {
      rect(x, top, 6, 174 - top, "#897358");
      rect(x - 2, top, 10, 5, "#fff3cb");
    };
    const trophy = (x, y) => {
      c.save();
      c.translate(x, y);
      path("M-15 -12h-9q-1 18 17 20M15 -12h9q1 18 -17 20", null, "#ffdf82", 4);
      path("M-16 -16h32q0 20 -12 24v8h9v5h-26v-5h9v-8q-12 -4 -12 -24Z", "#f2ad43", ink, 2);
      path("M-11 -11h22", null, "#fff0ae", 2);
      c.restore();
    };
    if (mode === "classic") {
      post(149, 104);
      path("M155 109h84v36h-84Z M155 121h84M155 133h84M168 109v36M181 109v36M194 109v36M207 109v36M220 109v36", null, "#fff1c6a0", 1);
      player(kits[0], 74, 102, 1.25, "spike");
      player(kits[1], 234, 123, 1.13, "block", -1);
      path("M20 83l24 -8M27 99l14 -6", null, "#fff4cd", 3);
      drawBall(155, 51, .88);
    } else if (mode === "endless") {
      post(225, 111);
      player(kits[0], 93, 132, 1.23, "block");
      path("M115 83Q165 16 232 60M143 103Q198 44 254 90", null, "#fff4d1", 3);
      drawBall(233, 59, .85);
    } else if (mode === "training") {
      player(kits[0], 119, 133, 1.28, "hold");
      drawBall(192, 104, .15);
    } else if (mode === "tournament" || mode === "season") {
      const flags = mode === "season" ? "#9dd5c6" : "#ffb573";
      path("M0 15Q150 62 300 15", null, "#535765", 2);
      for (let x = 15; x < 300; x += 27) {
        const y = 15 + 94 * (x / 300) * (1 - x / 300);
        path(`M${x - 7} ${y}h14l-7 13Z`, x % 2 ? flags : "#fff1bf");
      }
      trophy(150, mode === "season" ? 69 : 57);
      player(kits[1], 60, 138, .85, "stand");
      player(kits[2], 240, 138, .85, "stand", -1);
      player(kits[0], 150, mode === "season" ? 135 : 128, 1.12, mode === "season" ? "stand" : "block");
    } else if (mode === "chaos") {
      path("M78 68Q111 26 161 42T248 62M104 93Q183 115 232 75", null, "#fee9ad", 3);
      path("M157 17l-11 26h12l-6 23 26-34h-13l7-15Z", "#ffe271", "#896573", 2);
      player(kits[0], 77, 135, 1.04, "dive");
      player(kits[1], 235, 119, 1.17, "block", -1);
      drawBall(153, 94, .3);
      drawBall(214, 42, .68);
    } else {
      path("M136 154L146 75 165 62 161 154ZM214 157L224 65 250 45 241 157Z", "#9a625c44");
      player(kits[2], 244, 102, .78, "block", -1);
      player(kits[1], 186, 128, .94, "receive", -1);
      player(kits[0], 78, 129, 1.22, "spike");
      drawBall(136, 77, .4);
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
    if (court === "moon") drawMoonSky(0, 0, W, H);
    c.drawImage(bg, sideMargin * sceneryScale, 0, W * sceneryScale, bg.height, 0, 0, W, H);
    if (court === "rain") drawRainforestSides(0, W);
    drawNet();
    c.restore();
    c = previous;
  };
  return draw;
}
