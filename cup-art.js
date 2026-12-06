// Collectible-style court posters, drawn at a fixed resolution for crisp card art.
export function cupPoster(tier) {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 520;
  canvas.setAttribute("aria-hidden", "true");
  const c = canvas.getContext("2d");
  const palettes = [
    ["#75bebe","#f9d3a4","#537c83","#bb795d"],
    ["#56aba4","#ffe1a3","#397b71","#599b82"],
    ["#7797b9","#ffc49d","#716680","#bb826b"],
    ["#192d54","#6478a4","#293e5d","#387a82"],
  ];
  const [sky,horizon,ink,floor] = palettes[tier];
  function shape(d,fill,stroke,width=2) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  const gradient=c.createLinearGradient(0,0,0,370);
  gradient.addColorStop(0,sky);gradient.addColorStop(1,horizon);
  box(0,0,400,520,gradient);
  circle(299,181,38,tier===3?"#e4e7dd":"#ffe5ad");
  if(tier===0){
    for(let i=0;i<12;i++){
      const h=35+(i*37)%96,x=i*36-9;
      box(x,320-h,33,h,ink);box(x+9,315-h,16,5,ink);
      for(let y=327-h;y<315;y+=15)for(let col=0;col<3;col++)
        if((i+col+y)%3)box(x+4+col*9,y,4,5,"#ecd8aa");
    }
    shape("M0 320Q95 315 168 272Q259 327 400 309M168 320V258",null,"#374f59",5);
  } else if(tier===1){
    shape("M0 282l77 -69 42 29 79 -90 70 91 46 -36 86 78v48H0Z","#79aaa0");
    shape("M0 303q90 -70 174 -25t226 -12v88H0Z",ink);
    for(const x of [25,105,316,360]){
      box(x,267,5,63,"#654f3c");
      shape(`M${x+2} 221l-20 55h9l-16 22h54l-15 -22h8Z`,"#316552");
    }
  } else {
    shape("M-10 233Q200 351 410 233v108H-10Z",ink);
    for(let i=0;i<54;i++){
      const x=i*8,y=245+51*Math.sin(Math.PI*x/400);
      for(let j=0;j<3;j++)circle(x,y+j*9,1.8,["#efd3aa","#9cbcc0","#da9378"][(i+j)%3]);
    }
    for(const x of [27,371]){
      shape(`M${x} 312V187`,null,ink,5);
      if(tier===3){
        shape(`M${x-14} 188l48 111h61l-91 -115Z`,"#fff2be13");
        box(x-14,180,29,10,ink);
        for(let j=-1;j<=1;j++)circle(x+j*9,184,3,"#fff1bd");
      } else shape(`M${x+2} 187l31 6 -31 10Z`,"#bc6557");
    }
  }
  box(0,328,400,192,floor);
  shape("M0 442l82 -77h235l83 77Z M200 365v77",null,"#fff0ce",4);
  shape("M-5 335Q200 346 405 335v32Q200 378 -5 367Z","#31494133");
  for(let x=0;x<400;x+=15)shape(`M${x} 338v31`,null,"#fff4d387",1);
  for(let y=336;y<=367;y+=8)shape(`M0 ${y}Q200 ${y+12} 400 ${y}`,null,"#fff4d397",1);
  shape("M0 335Q200 347 400 335",null,"#fff4d8",4);
  return canvas;
}
