function pause() {
  if (mode == "play") {
    mode = "pause";
    held = {};
    stick = null;
    music(null);
    buttons = [];
  } else if (mode == "pause") {
    mode = "play";
    buttons = [];
    music("play");
  }
}
function full() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function scores() {
  try {
    return JSON.parse(localStorage.getItem("OB1")) || [];
  } catch {
    return [];
  }
}
let board = null,
  shared = null;
async function online() {
  if (!window.leaderboardURL) return;
  try {
    const r = await fetch(window.leaderboardURL);
    if (r.ok) {
      let a = await r.json();
      shared = a
        .filter(
          (v) =>
            /^[A-Z]{3}$/.test(v.name) &&
            Number.isInteger(v.score) &&
            Number.isInteger(v.completed),
        )
        .slice(0, 8);
    }
  } catch {
    shared = null;
  }
}
function register() {
  let name = input.value.toUpperCase();
  if (!/^[A-Z]{3}$/.test(name)) {
    input.focus();
    return;
  }
  let record = { name, score, completed };
  board = [...(board || scores()), record]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  try {
    localStorage.setItem("OB1", JSON.stringify(board));
  } catch {}
  if (window.leaderboardURL)
    fetch(window.leaderboardURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    })
      .then(online)
      .catch(() => {});
  scene("ranks");
}
function sparks(x, y, n = 57) {
  for (let i = 1; i < n; i++) {
    let d = (clock * 100 + i * 29) % 220;
    box(
      x + Math.sin(17 * i) * d,
      y + Math.cos(17 * i) * d,
      2 + (i % 5),
      3,
      i % 2 ? Y : C,
    );
  }
}
function title() {
  pic("title", 302, 0, 663, 540);
  let grad = g.createLinearGradient(289, 0, 363, 0);
  grad.addColorStop(0, D);
  grad.addColorStop(1, "transparent");
  box(0, 0, 363, 540, grad);
  for (let i = 0; i < 24; i++)
    box((i * 63) % 349, 540 - ((clock * 38 + i * 185) % 540), 2, 4, C);
  g.save();
  g.translate(345, 0);
  g.transform(1, 0, -0.102, 1, 0, 0);
  box(0, 0, 4, 540, C);
  box(-8, 0, 3, 540, "#345791");
  g.restore();
  pic("logo", 4, 22, 355, 130);
  g.save();
  g.globalCompositeOperation = "screen";
  glow(((clock * 170) % 680) - 100, 94, 56, "#ffffffaf");
  g.restore();
  label("COLLECT. RECRUIT. ESCAPE FOR LUNCH.", 174, 165, 14, C);
  let a = [
    ["START GAME", fresh],
    ["HOW TO PLAY", () => scene("help")],
    ["CHARACTERS", () => scene("cast")],
    [
      "HIGH SCORES",
      () => {
        online();
        scene("ranks");
      },
    ],
    ["SOUND " + (sound ? "ON" : "OFF"), mute],
    ["FULLSCREEN", full],
  ];
  a.forEach(([s, f], i) =>
    btn(s, 33, 199 + i * 45, 248, 38, f, i == selection),
  );
  if (t % 1.25 < 0.9) label("›  PRESS START", 158, 498, 17, Y);
}
function page() {
  pic("title", 0, -50, 960, 640);
  box(0, 0, 960, 540, "#030c21ed");
  label(
    {
      cast: "CHARACTERS",
      help: "HOW TO PLAY",
      ranks: "HIGH SCORES",
      pause: "PAUSED",
      score: won ? "FREEDOM ACHIEVED" : "TIME UP",
    }[mode],
    480,
    55,
    39,
    Y,
  );
  if (mode == "cast") {
    ids.forEach((id, i) => {
      let x = 76 + i * 103;
      panel(x, 106, 89, 117, card == i ? Y : C);
      pic(id + "-portrait", x + 3, 109, 83, 83);
      label(id, x + 44, 208, 18);
      buttons.push({ x, y: 106, w: 89, h: 117, fn: () => (card = i) });
    });
    sprite(ids[card], 215, 429, 183, 1, 1 + (Math.floor(t * 8) % 4));
    label(ids[card] + "   /   " + skills[card], 335, 304, 27, C, "left");
    label(help[card], 335, 351, 19, W, "left", 560);
  } else if (mode == "help") {
    let list = [
      ["MOVE", "WASD / arrows or joystick. Hold Shift or RUN to sprint."],
      ["INTERACT", "E / USE near a friend, gold part, crate, ladder or exit."],
      ["HIDE", "Hold Space / DUCK next to a wall. Break sight to lose ADR."],
      ["RECRUIT", "Green dots join your crew. Use 1–5 or tap their abilities."],
      ["ESCAPE", "Take the gold part and a friend to the purple KELUAR exit."],
      ["WATCH OUT", "Leave JOE before he calls ADR. Getting caught costs 15s."],
      ["PAUSE", "Esc or II to pause. Rotate phones to landscape."],
    ];
    list.forEach(([a, b], i) => {
      label(a, 84, 124 + i * 47, 18, C, "left");
      label(b, 249, 124 + i * 47, 18, W, "left", 655);
    });
  } else if (mode == "ranks") {
    let rows = shared || board || scores();
    label(
      "RANK               CREW                 SCORE                FLOOR",
      480,
      112,
      19,
      C,
    );
    if (!rows.length) label("No escapes recorded yet.", 480, 248, 23);
    rows.forEach((a, i) =>
      [i + 1, a.name, a.score, a.completed].forEach((v, j) =>
        label(v, 218 + j * 175, 152 + i * 37, 22, i ? W : Y),
      ),
    );
  } else if (mode == "score") {
    label(
      "SCORE   " + score + "       /       FLOORS   " + completed + " OF 5",
      480,
      127,
      24,
      C,
    );
    label("ENTER THREE INITIALS", 480, 194, 18);
    btn("SAVE SCORE", 330, 328, 300, 48, register, true);
    btn(won ? "PLAY AGAIN" : "RETRY FLOOR", 330, 392, 300, 48, () =>
      won ? fresh() : start(true),
    );
  } else {
    [
      ["RESUME", pause],
      ["RETRY FLOOR", () => start(true)],
      ["RESTART GAME", fresh],
      ["SOUND " + (sound ? "ON" : "OFF"), mute],
      ["FULLSCREEN", full],
    ].forEach(([s, f], i) => btn(s, 325, 116 + i * 62, 310, 48, f, i == 0));
  }
  btn("MAIN MENU", 364, 470, 232, 46, () => scene("title"));
}
function next() {
  if (mode == "intro") start();
  else if (mode == "desk") scene("lunch");
  else if (mode == "lunch") {
    if (L == 4) scene("final");
    else {
      L++;
      start();
    }
  } else if (mode == "final") scene("score");
}
function cut() {
  let duration = { intro: 10, desk: 4, lunch: 6, final: 12 }[mode];
  if (t >= duration) {
    next();
    return;
  }
  if (mode == "intro") {
    if (t < 6) {
      let z = t * 6;
      pic("bg0", -z, -z, 960 + 2 * z, 540 + z);
      panel(25, 23, 289, 40);
      label("STRESS", 78, 44, 15);
      box(124, 35, Math.min(174, t * 39), 16, R);
      if (Math.floor(t * 1.9) != Math.floor((t - delta) * 1.9)) fx("talk");
      if (t > 2) {
        panel(27, 376, 780, 135, Y);
        face("HFZ", t < 4.6 ? 2 : 1, 37, 385, 99);
        label(
          "I'm stressed. I need to talk or release my tension!",
          465,
          438,
          24,
          W,
          "center",
          619,
        );
      }
    } else {
      pic("bg1", 0, 0, 960, 540);
      g.globalAlpha = 0.7;
      suit(4, 480, 281, 414 + 13 * (t - 6));
      g.globalAlpha = 1;
      tag("MISSION: OPERATION BUTTERFLY", 480, 67, C, 26);
      tag(
        "Collect the parts. Find your friends. Escape for lunch.",
        480,
        431,
        Y,
        20,
      );
    }
  } else if (mode == "desk") {
    pic("bg1", 0, 0, 960, 540);
    tag("WORKSTATION    /    " + parts[L], 480, 59, C, 22);
    if (t < 0.8) {
      if (L) suit(L - 1, 480, 290, 440);
      pic("parts", L * 80, 0, 80, 80, 419, 26 + t * 252, 122, 122);
    } else {
      suit(
        L,
        480,
        290,
        442,
        L >= 3 ? 0.25 + 0.75 * Math.abs(Math.sin(t * 2)) : 1,
      );
      if (t < 2.2) sparks(480, 294);
    }
    tag("ASSEMBLY   " + (L + 1) * 20 + "%", 480, 445, Y, 25);
  } else if (mode == "lunch") {
    pic("bg2", 0, 0, 960, 540);
    let x = 300 + Math.max(0, t - 3) ** 2 * 200;
    [driver, 5, ...crew.filter((i) => i != driver)].forEach((i, j) => {
      let v = t - j * 0.25;
      if (v < 1.55)
        sprite(ids[i], 125 + v * 206, 400, 90, 1, 5 + (Math.floor(t * 10) % 4));
    });
    pic("car" + driver, x, 313, 370, 154);
    if (t > 1.55) face(ids[driver], 0, x + 185, 339, 38);
    if (t > 1.8) face("HFZ", 0, x + 99, 339, 38);
    if (t > 3.85) {
      [5, ...crew].forEach((i, j) =>
        face(ids[i], 0, 480 - (crew.length + 1) * 47 + j * 94, 255, 88),
      );
      tag("LUNCH CREW", 480, 394, Y, 21);
    }
    panel(106, 33, 748, 145, C);
    label("LUNCH ESCAPE SUCCESSFUL!", 480, 74, 36, Y);
    label(
      "DRIVER  " +
        ids[driver] +
        "     /     SCORE  " +
        score +
        "     /     TIME BONUS  +" +
        10 * Math.ceil(remaining),
      480,
      119,
      19,
    );
    label(
      "RECRUITED  " +
        stats.recruits +
        "      •      CAUGHT  " +
        stats.caught +
        "      •      SKILLS  " +
        stats.abilities,
      480,
      150,
      15,
      C,
    );
  } else {
    if (t < 5.5) {
      box(0, 0, 960, 540, "#020717");
      glow(482, 234, 350, "#62c5ff66");
      box(370, 35, 220, 7, W);
      g.save();
      g.scale(2, 2);
      for (let i = 2; i < 6; i++) tileArt(i == 3 ? 2 : 1, i * 64, 124);
      g.restore();
      sprite("ADR", 335, 410, 190, 1);
      let x = 605 + Math.max(0, t - 5) * 700;
      if (t > 3.3) {
        suit(4, x, 344, 398, clamp((t - 3.3) * 0.8, 0.1, 1));
        sparks(x, 330);
        if (t - delta <= 3.3) fx("fly");
      }
      sprite("HFZ", x, 410, 190, t < 5 ? 3 : 1);
      tag(
        t < 2.1 ? "ADR    Come, and let's talk." : "HFZ    Ko tunggu jap yea.",
        480,
        117,
        Y,
        23,
      );
    } else {
      pic("bg3", 0, 0, 960, 540);
      let v = Math.max(0, t - 7),
        x = 480 + v * v * 42,
        y = 416 - v * 164;
      glow(x, y, 147, "#32ecffff");
      suit(4, x, y - 45, 395, clamp((t - 5.5) * 0.9, 0.2, 1));
      sprite("HFZ", x, y, 145, 2);
      if (v > 0) {
        for (let i of [-1, 1])
          box(x + i * 29 - 5, y - 9, 10, 55 + 20 * Math.random(), C);
        if (v <= delta) fx("fly");
      }
      sprite("ADR", 185, 474, 108, 2);
      tag("?", 185, 339, Y, 32);
      if (t > 9) {
        box(0, 0, 960, 540, "#030c21ae");
        face("ADR", 2, 96, 183, 130);
        label("OPERATION BUTTERFLY COMPLETE", 572, 228, 34, Y, "center", 647);
        label("FREEDOM ACHIEVED.", 572, 287, 28, C);
      }
    }
  }
  btn("SKIP  ›", 819, 476, 121, 46, next);
  box(0, 536, (960 * t) / duration, 4, C);
}
function coords(e) {
  let b = canvas.getBoundingClientRect();
  return [
    ((e.clientX - b.left) * 960) / b.width,
    ((e.clientY - b.top) * 540) / b.height,
  ];
}
function hit(x, y) {
  return buttons.findIndex(
    (b) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h,
  );
}
let presses = {};
function drag(x, y) {
  let d = Math.max(44, Math.hypot(x - 102, y - 411));
  stick.x = (x - 102) / d;
  stick.y = (y - 411) / d;
  if (d == 44 && Math.hypot(x - 102, y - 411) < 10) stick.x = stick.y = 0;
}
canvas.onpointerdown = (e) => {
  audio();
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType == "touch") touch = true;
  let [x, y] = coords(e);
  if (mode == "play" && touch && x < 203 && y > 296) {
    stick = { id: e.pointerId };
    drag(x, y);
    return;
  }
  let b = buttons[hit(x, y)];
  if (!b) return;
  if (b.key) {
    held[b.key] = true;
    presses[e.pointerId] = b.key;
  } else b.fn();
};
canvas.onpointermove = (e) => {
  let [x, y] = coords(e);
  if (stick?.id == e.pointerId) drag(x, y);
  else if (e.pointerType == "mouse") {
    hover = hit(x, y);
    canvas.style.cursor = hover >= 0 ? "pointer" : "default";
    if (mode == "title" && hover >= 0) selection = hover;
  }
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (stick?.id == e.pointerId) stick = null;
  delete held[presses[e.pointerId]];
  delete presses[e.pointerId];
};
input.oninput = () =>
  (input.value = input.value.toUpperCase().replace(/[^A-Z]/g, ""));
window.onkeydown = (e) => {
  audio();
  let k = e.code;
  if (mode == "score") {
    if (k == "Enter") register();
    return;
  }
  e.preventDefault();
  if (e.repeat) return;
  held[k] = true;
  if (mode == "play") {
    if (k == "Escape") pause();
    if (k == "KeyE") interact();
    if (/^Digit[1-5]$/.test(k)) skill(Number(k[5]) - 1);
  } else if (mode == "title") {
    if (k == "ArrowDown" || k == "ArrowUp")
      selection = (selection + (k == "ArrowUp" ? 5 : 1)) % 6;
    if (k == "Enter" || k == "Space") buttons[selection]?.fn();
  } else if (["intro", "desk", "lunch", "final"].includes(mode)) {
    if (["Enter", "Space", "Escape"].includes(k)) next();
  } else if (mode == "pause" && ["Escape", "Enter"].includes(k)) pause();
  else if (k == "Escape") scene("title");
};
window.onkeyup = (e) => delete held[e.code];
window.onblur = () => {
  held = {};
  stick = null;
  if (mode == "play") pause();
};
let delta = 0;
function frame(now) {
  delta = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += delta;
  t += delta;
  buttons = [];
  box(0, 0, 960, 540, D);
  if (mode == "play") update(delta);
  if (mode == "error")
    label("ASSETS UNAVAILABLE   /   Reload the game", 480, 270, 24, R);
  else if (mode == "loading")
    label(
      "BOOTING    /    " + Math.round((progress / 60) * 100) + "%",
      480,
      270,
      24,
      C,
    );
  else if (mode == "title") title();
  else if (mode == "play") {
    world();
    hud();
  } else if (["intro", "desk", "lunch", "final"].includes(mode)) cut();
  else page();
  for (let i = 0; i < 540; i += 4) box(0, i, 960, 1, "#02092112");
  requestAnimationFrame(frame);
}
load().catch((e) => {
  console.error(e);
  mode = "error";
});
requestAnimationFrame(frame);
