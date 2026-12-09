// Artwork is shared by the achievement cards, their details, and the results reveal.
const ink = "#102b39";
const cream = "#fff3d6";
const palettes = {
  firstSave: ["#ffcd99", "#ed845c", "#ffedbc"],
  tenReturns: ["#a7e2ea", "#53aabc", "#e2f9f0"],
  cupChampion: ["#ffdf84", "#df9a42", "#fff0ae"],
  firstWin: ["#aee0d2", "#539a8e", "#eaf8cf"],
  powerFinish: ["#ffb990", "#dd6859", "#ffebae"],
  saveSpecialist: ["#c5d3f3", "#7a89bf", "#ecf0ff"],
};

export function achievementArt(id) {
  const canvas = document.createElement("canvas");
  canvas.className = "achievement-art";
  canvas.width = 480;
  canvas.height = 264;
  canvas.setAttribute("aria-hidden", "true");
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.lineCap = c.lineJoin = "round";
  const [paper, shade, light] = palettes[id];
  function shape(path, fill, stroke = ink, width = 2.5) {
    const p = new Path2D(path);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function circle(x, y, r, fill, stroke = ink) {
    const p = new Path2D();
    p.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill(p);
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2.5;
      c.stroke(p);
    }
  }
  function ball(x, y, r) {
    c.save();
    c.translate(x, y);
    c.scale(r / 16, r / 16);
    circle(0, 0, 16, cream);
    shape("M-5 -4Q-4 -14 5 -15Q11 -12 13 -7Q3 -8 -5 -4Z", "#f38b58", null);
    shape("M-5 -4Q6 -1 13 8Q9 14 3 15Q3 4 -5 -4Z", "#48a0b1", null);
    shape("M-5 -4Q-7 5 -13 7Q-16 0 -13 -6Q-10 -7 -5 -4Z", "#f0c14e", null);
    shape("M-5 -4Q-3 -12 4 -16M-5 -4Q7 -2 14 8M-5 -4Q-6 3 -13 8", null, ink, 1.3);
    c.restore();
  }

  shape("M120 4L181 19L200 57L181 101L120 127L59 101L40 57L59 19Z", ink, null);
  shape("M120 6L179 21L197 55L178 97L120 122L62 97L43 55L61 21Z", paper, cream, 3);
  shape("M47 57L120 117L193 57L175 92L120 117L65 92Z", shade, null);
  shape("M66 36L84 22L107 15L94 27Z M137 15L161 23L178 38L151 28Z", light, null);

  if (id === "firstSave") {
    shape("M55 93Q83 85 129 89L151 94Q98 107 62 100Z", cream, null);
    shape("M53 91L67 85M64 101L81 97M52 76L66 73", null, ink, 2);
    shape("M105 70L80 72L71 84L60 83L62 75L73 63L99 56Z", "#34566a");
    shape("M106 70L88 83L78 85L76 93L85 96L100 91L122 78Z", "#34566a");
    shape("M95 58L113 48L135 64L124 80L104 78Z", "#e9744c");
    shape("M103 56L128 72L124 77L98 62Z", cream, null);
    shape("M125 61L144 70L166 63L173 67L168 73L144 80L123 73Z", "#bb7956");
    circle(128, 47, 13, "#bb7956");
    shape("M116 45Q110 38 121 33Q135 30 141 42L139 46L116 43Z", "#382e37");
    shape("M118 43L138 46", null, cream, 3);
    shape("M168 56Q176 55 180 47M158 52L168 45", null, ink, 2);
    ball(170, 33, 13);
  } else if (id === "tenReturns") {
    shape("M74 64Q88 20 140 36L148 41M166 66Q153 111 101 94L92 88", null, cream, 7);
    shape("M74 64Q88 20 140 36L148 41M166 66Q153 111 101 94L92 88", null, ink, 2.3);
    shape("M137 43L149 41L146 30Z M93 99L91 88L103 87Z", "#ee8b58");
    shape("M86 58L151 53V80L86 85Z", "#62afbb");
    shape("M86 65L151 60M86 73L151 68M86 80L151 75M98 57V84M111 56V83M124 55V82M137 54V81", null, ink, 1);
    shape("M85 55L152 50V56L85 61Z", cream);
    shape("M84 57V96M153 53V91", null, ink, 3);
    ball(105, 39, 14);
    ball(151, 88, 12);
  } else if (id === "cupChampion") {
    shape("M96 54Q72 35 70 58L80 52L79 63L93 60M144 54Q168 35 170 58L160 52L161 63L147 60", "#8db3a0");
    shape("M97 70Q69 62 72 82L80 74L81 85L98 78M143 70Q171 62 168 82L160 74L159 85L142 78", "#8db3a0");
    shape("M98 37H83V49Q85 63 103 65L103 55Q93 53 93 46H99Z M142 37H157V49Q155 63 137 65L137 55Q147 53 147 46H141Z", "#e89943");
    shape("M98 33H142V56Q140 71 126 74V85L137 91V99H103V91L114 85V74Q100 71 98 56Z", "#f5b63c");
    shape("M98 33H142V39H98Z M104 93H136", cream);
    shape("M120 43L124 51L133 52L127 58L128 66L120 62L112 66L113 58L107 52L116 51Z", cream, ink, 1.8);
    shape("M71 30L74 37L81 40L74 43L71 50L68 43L61 40L68 37Z M165 25L167 30L173 32L167 35L165 40L162 35L157 32L162 30Z", cream, ink, 1.5);
  } else if (id === "firstWin") {
    shape("M86 94L100 26", null, ink, 5);
    shape("M102 30Q126 18 148 32L166 32L148 52L157 70Q129 69 93 67Z", "#fff3d6");
    shape("M98 49Q128 37 149 50L148 52L154 64Q130 61 95 61Z", "#e88953", null);
    shape("M111 47L119 55L136 39", null, ink, 4);
    ball(137, 85, 17);
  } else if (id === "powerFinish") {
    shape("M163 21L127 55L149 55L92 109L105 73L80 73L116 21Z", "#ffd25a", ink, 3);
    shape("M75 43L93 28M68 68L87 51M151 81L171 63", null, ink, 2.5);
    ball(150, 72, 17);
  } else if (id === "saveSpecialist") {
    shape("M76 58L89 34L105 38L95 59L110 57L116 68L103 84L92 98L72 87L67 72Z", "#e88968");
    shape("M164 58L151 34L135 38L145 59L130 57L124 68L137 84L148 98L168 87L173 72Z", "#e88968");
    shape("M72 88L86 98L96 88M168 88L154 98L144 88", null, cream, 4);
    ball(120, 46, 18);
    shape("M78 35L73 26M162 35L167 26M118 19L120 13", null, ink, 2.5);
  }

  return canvas;
}
