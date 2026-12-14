function sprite(id, x, y, size = 74, row = 0, frame = 0) {
  pic(
    id,
    96 * frame,
    112 * row,
    96,
    112,
    x - size * 0.43,
    y - size,
    size * 0.86,
    size,
  );
}
function face(id, i, x, y, s) {
  pic(id + "-faces", i * 160, 0, 160, 188, x, y, s, s * 1.175);
}
function suit(i, x, y, s, f = 1) {
  pic("suit" + i, x - (s * f) / 2, y - s * 0.305, s * f, s * 0.61);
}
function tag(s, x, y, k = C, size = 14) {
  let w = s.length * size * 0.66 + 14;
  panel(x - w / 2, y - 12, w, 24, k);
  label(s, x, y + 1, size, k);
}
function ring(x, y, r, k, b = 3) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.strokeStyle = k;
  g.lineWidth = b;
  g.stroke();
}
function tileArt(i, x, y) {
  pic("tiles", i * 32, 0, 32, 48, x, y - 32, 64, 96);
}
function drawCone() {
  g.beginPath();
  g.moveTo(B.x, B.y);
  for (let a = -angle(); a <= angle() + 0.001; a += 0.02) {
    let x = Math.cos(B.angle + a),
      y = Math.sin(B.angle + a),
      i = 0;
    while (i < range() && !wall(B.x + x * i, B.y + y * i)) i += 4;
    g.lineTo(B.x + x * i, B.y + y * i);
  }
  g.closePath();
  g.fillStyle = B.state == "PURSUE" ? "#ff183b80" : "#ff932855";
  g.fill();
  g.strokeStyle = "#ff9957";
  g.lineWidth = 2;
  g.stroke();
}
function actor(a, id) {
  let { x, y, dir } = a,
    sleep = timer > 0 && a === npcs[noise],
    me = a == P;
  g.beginPath();
  g.ellipse(x, y + 4, 23, 7, 0, 0, 7);
  g.fillStyle = "#02091a88";
  g.fill();
  if (me) {
    ring(x, y, 19, mint, 2);
    if (hidden || inv > 0) g.globalAlpha = 0.6;
    if (got && L == 4) suit(4, x, y - 24, 108, 0.85 + 0.13 * Math.sin(t * 9));
  }
  if (sleep && noise == 1) {
    tileArt(5, x - 32, y - 39);
    dir = 0;
  }
  let f = a.walk
    ? 1 + (Math.floor(clock * (me && run ? 14 : 9)) % 4) + (me && run ? 4 : 0)
    : 0;
  if (sleep || (me && duck)) f = 9;
  if (me && act > 0) {
    dir = 4;
    f = 0;
  }
  sprite(id, x, y + 5 + (a.walk ? 0 : Math.sin(clock * 4) * 1.5), 74, dir, f);
  g.globalAlpha = 1;
  if (id == "ZUL" && dir != 0) {
    let side = dir == 3 ? 1 : -1;
    box(x + side * 14 - 6, y - 31, 13, 19, "#543727");
    box(x + side * 14 - 5, y - 29, 11, 7, "#c4834e");
    box(x + side * 20, y - 39, 3, 23, Y);
    box(x + side * 20 - 3, y - 20, 9, 8, "#b6cbe1");
  }
  if (me && hidden) tag("HIDDEN", x, y - 78, mint);
  if (sleep) {
    ring(x, y, 30 + ((t * 67) % 130), "#ffdf6699");
    tag(noise == 1 ? "ZZZ" : "♫  COACHING!", x, y - 80, Y);
  }
  if (a === B)
    tag(
      B.state == "PATROL" || B.state == "RETURN"
        ? "ADR"
        : B.state == "SUSPICIOUS"
          ? "?"
          : B.state == "PURSUE"
            ? "! ADR"
            : B.state,
      x,
      y - 80,
      R,
    );
  if (a === J)
    tag(
      J.ask ? (J.ask > 1.6 ? "!" : "? I want to ask!") : "JOE",
      x,
      y - 80,
      "#ff9a4a",
    );
  if (a.i != null && !crew.includes(a.i))
    tag("+ " + id, x, y - 79 + 3 * Math.sin(clock * 4), mint);
}
function world() {
  camX = clamp(P.x - 450, 0, w * T - 960);
  camY = h * T < 540 ? -68 : clamp(P.y - 277, -68, h * T - 480);
  g.save();
  g.translate(-Math.round(camX), -Math.round(camY));
  g.imageSmoothingEnabled = false;
  let objects = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let i = map[y][x],
        u = x * T,
        v = y * T;
      if (u < camX - 65 || u > camX + 960 || v < camY - 65 || v > camY + 580)
        continue;
      tileArt(0, u, v);
      if ((x + y) % 2) box(u, v, 64, 64, "#031c351a");
      if (underground) box(u, v, 64, 64, "#6d301694");
      if (i) objects.push([v + 37, () => tileArt(i, u, v)]);
    }
  if (underground) {
    for (let a of [pos(1, 3), ladder]) {
      tileArt(11, a.x - 32, a.y - 20);
      tag(a == ladder ? "SHORTCUT" : "RETURN", a.x, a.y - 49, Y);
    }
    if (!bonus) tag("♦ CACHE", loot.x, loot.y, Y);
  } else {
    drawCone();
    let k = got && crew.length ? mint : R;
    glow(exit.x, exit.y, 70, k + "aa");
    tag("KELUAR", exit.x - 60, exit.y - 48, k);
    if (!got) {
      let x = goal.x,
        y = goal.y + 4 * Math.sin(t * 4);
      glow(x, y, 66, "#ffd540dc");
      ring(x, y, 31, Y);
      pic("parts", L * 80, 0, 80, 80, x - 26, y - 26, 52, 52);
      tag(parts[L], x, y - 55, Y);
    }
    for (let a of [...npcs, B, ...(L ? [J] : [])])
      objects.push([a.y, () => actor(a, a.id || (a === B ? "ADR" : "JOE"))]);
  }
  objects.push([P.y + 0.1, () => actor(P, "HFZ")]);
  objects.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]());
  for (let x = 120; x < w * T; x += 330)
    for (let y = 95; y < h * T; y += 260)
      glow(x, y, 180, underground ? "#ff8f3155" : "#3addff22");
  for (let a of points)
    tag(
      (a.n > 0 ? "+" : "") + a.n,
      a.x,
      a.y - 78 - (1.15 - a.d) * 44,
      a.n > 0 ? Y : R,
      17,
    );
  g.restore();
}
function minimap() {
  let s = Math.min(7, 162 / w),
    x = P.x - camX > 705 && P.y - camY < 300 ? 16 : 944 - w * s,
    y = 78;
  panel(x - 5, y - 5, w * s + 10, h * s + 10);
  map.forEach((row, j) =>
    row.forEach((a, i) => {
      if (a) box(x + i * s, y + j * s, s, s, "#486889");
    }),
  );
  function dot(a, k, r = 6) {
    box(x + (a.x / T) * s - r / 2, y + (a.y / T) * s - r / 2, r, r, k);
  }
  if (!underground) {
    dot(exit, "#a386ff", 9);
    if (!got) dot(goal, Y, 9);
    dot(B, R, 8);
    if (L) dot(J, "orange");
    npcs.filter((a) => !crew.includes(a.i)).forEach((a) => dot(a, mint));
  } else {
    dot(ladder, mint);
    if (!bonus) dot(loot, Y);
  }
  dot(P, W, 8);
  panel(x - 5, y + h * s + 4, w * s + 10, 22);
  if (underground) label("TUNNEL", x + (w * s) / 2, y + h * s + 16, 13, Y);
  else
    ["YOU", "PART", "EXIT"].forEach((a, i) =>
      label(
        a,
        x + (w * s * (i + 0.5)) / 3,
        y + h * s + 16,
        13,
        [W, Y, "#b99aff"][i],
      ),
    );
}
function hud() {
  box(0, 0, 960, 64, "#051329f7");
  box(0, 62, 960, 2, C);
  pic("HFZ-portrait", 8, 5, 51, 51);
  label("LV 0" + (L + 1), 72, 17, 15, C, "left");
  label(levels[L], 72, 41, 21, W, "left", 197);
  label("TIME", 327, 15, 13, C);
  label(Math.ceil(remaining) + "s", 327, 41, 30, remaining < 30 ? R : Y);
  label("SCORE", 452, 15, 13, C);
  label(String(score).padStart(6, "0"), 452, 41, 24);
  label("SUIT   " + (L + Number(got)) * 20 + "%", 582, 17, 14, C);
  for (let i = 0; i < 5; i++)
    box(521 + i * 25, 34, 21, 12, i < L + Number(got) ? Y : "#304865");
  label(
    got ? "+ " + parts[L] : "♦ " + parts[L],
    766,
    20,
    17,
    got ? mint : Y,
    "center",
    192,
  );
  label("CREW  " + crew.length + " / 5", 766, 44, 15, W);
  btn("II", 893, 6, 58, 49, pause);
  minimap();
  if (toast?.d > 0) {
    let { s, k, id } = toast;
    panel(185, 365, 585, 46, k);
    if (id) pic(id + "-portrait", 187, 367, 42, 42);
    label(s, id ? 494 : 477, 389, 18, k, "center", id ? 525 : 563);
    if (id && ids.indexOf(id) < 5) {
      let size = 66 + Math.sin(t * 6) * 6;
      pic(
        "effects",
        ids.indexOf(id) * 80,
        0,
        80,
        80,
        480 - size / 2,
        117,
        size,
        size,
      );
    }
    if (id == "FRZ" || id == "FIO")
      for (let i = 0; i < 9; i++)
        ring(
          426 + Math.sin(i * 23) * 73,
          315 - ((t * 80 + i * 32) % 141),
          id == "FRZ" ? 10 : 5,
          id == "FRZ" ? Y : "#ff61cc",
          4,
        );
  }
  if (B.state == "PURSUE" && !underground)
    tag("WARNING! ADR ALERTED", 480, 145, R, 17);
  let s = context();
  if (!touch && s) tag("[ E ]  " + s, 480, 438, Y, 18);
  for (let i = 0; i < 5; i++) {
    let x = touch ? 222 + i * 92 : 16 + i * 112,
      k = crew.includes(i),
      d = cool[i];
    panel(x, 471, touch ? 85 : 105, 60, k ? (d ? R : C) : "#46516b");
    g.globalAlpha = k ? 1 : 0.55;
    if (!touch) pic(ids[i] + "-portrait", x + 4, 480, 40, 40);
    label(
      i + 1 + " " + ids[i],
      x + (touch ? 42 : 74),
      490,
      16,
      k ? W : "#a1b2ce",
    );
    label(
      d
        ? d == Infinity
          ? "USED"
          : Math.ceil(d) + "s"
        : ["×2", "ZZZ", "SING", "HATCH", "+30s"][i],
      x + (touch ? 42 : 74),
      513,
      14,
      k ? Y : W,
    );
    g.globalAlpha = 1;
    buttons.push({ x, y: 471, w: touch ? 85 : 105, h: 60, fn: () => skill(i) });
  }
  if (touch) {
    ring(102, 411, 73, "#eafaffaa", 4);
    glow(102, 411, 80, "#061431dd");
    ring(102 + (stick?.x || 0) * 44, 411 + (stick?.y || 0) * 44, 23, C, 10);
    for (let [name, x, y, key] of [
      ["RUN", 860, 335, "ShiftLeft"],
      ["DUCK", 738, 437, "Space"],
    ]) {
      btn(name, x - 44, y - 35, 88, 70, () => {}, held[key]);
      buttons.at(-1).key = key;
    }
    btn(s || "USE", 806, 403, 136, 93, interact, !!s, 21);
  } else {
    panel(583, 471, 361, 60);
    label(
      "E   Interact    /    SPACE   Hide    /    SHIFT   Run",
      763,
      490,
      15,
    );
    label(
      !got
        ? "Follow gold ♦   •   Green dots are friends"
        : crew.length
          ? "Head to the purple exit"
          : "Recruit a green friend",
      763,
      514,
      15,
      Y,
    );
  }
  if (freeze > 0) {
    panel(222, 173, 516, 190, R);
    face("ADR", 0, 233, 184, 139);
    face("HFZ", 1, 589, 184, 139);
    label("Come, and let's talk.", 480, 233, 19, W, "center", 214);
    label("−15 SECONDS", 480, 295, 24, R);
  }
}
