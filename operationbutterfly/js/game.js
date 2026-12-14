let L,
  score,
  crew,
  checkpoint,
  won,
  map,
  w,
  h,
  P,
  B,
  J,
  npcs,
  goal,
  exit,
  got,
  driver,
  remaining,
  cool,
  underground,
  entry,
  bonus,
  noise,
  timer,
  alertTime,
  inv,
  freeze,
  toast,
  points,
  duck,
  run,
  hidden,
  camX,
  camY,
  stats,
  completed,
  act,
  patrol,
  ladder,
  loot,
  trail;
const T = 64,
  tile = (v) => Math.floor(v / T),
  pos = (x, y) => ({ x: x * T + 32, y: y * T + 32, dir: 0 }),
  solid = (x, y) => !!map[y]?.[x] || x < 0 || y < 0 || x >= w || y >= h,
  wall = (x, y) => solid(tile(x), tile(y));
function fresh() {
  L = score = completed = 0;
  crew = [];
  won = false;
  scene("intro");
}
function start(retry = false) {
  if (retry) {
    score = checkpoint.score;
    crew = checkpoint.crew.slice();
  } else checkpoint = { score, crew: crew.slice() };
  let a = floorPlan(L);
  w = a.w;
  h = a.h;
  map = a.m;
  P = pos(1, 1);
  B = {
    ...pos(w - 2, Math.floor(h / 2)),
    angle: Math.PI,
    state: "PATROL",
    route: 0,
  };
  J = pos(w - 2, h - 2);
  npcs = ids
    .slice(0, 5)
    .map((id, i) => ({
      ...pos(...(crew.includes(i) ? [1, 1] : a.slots[(i + L) % 5])),
      i,
      id,
    }));
  goal = pos(...a.part);
  exit = pos(w - 2, 1);
  got = underground = bonus = hidden = duck = run = false;
  driver = null;
  remaining = 120;
  cool = [0, 0, 0, 0, 0];
  noise = timer = alertTime = inv = freeze = act = 0;
  toast = null;
  points = [];
  trail = [];
  stats = { caught: 0, recruits: 0, abilities: 0 };
  scene("play");
  say(
    "0" +
      (L + 1) +
      "  /  " +
      levels[L] +
      "     •     Find the gold part and recruit a friend",
    C,
    3,
  );
}
function say(s, k = Y, d = 2, id = null) {
  toast = { s, k, d, id };
}
function add(n, p = P) {
  score += n;
  points.push({ ...p, n, d: 1.15 });
}
function line(a, b) {
  let d = dist(a, b),
    steps = Math.ceil(d / 7);
  for (let i = 1; i < steps; i++)
    if (wall(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps))
      return false;
  return true;
}
function near(p, d = 79) {
  return dist(P, p) < d && line(P, p);
}
function move(a, x, y, v) {
  let d = Math.hypot(x, y);
  a.walk = false;
  if (!d) return;
  a.dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 0 : 2;
  let open = (u, v) =>
    [-12, 12].every((i) => [-12, 12].every((j) => !wall(u + i, v + j)));
  let dx = (x / d) * v,
    dy = (y / d) * v;
  if (open(a.x + dx, a.y)) {
    a.x += dx;
    a.walk = !!dx;
  }
  if (open(a.x, a.y + dy)) {
    a.y += dy;
    a.walk ||= !!dy;
  }
}
function path(a, b) {
  let from = tile(a.y) * w + tile(a.x),
    to = tile(b.y) * w + tile(b.x),
    q = [from],
    prev = { [from]: -1 };
  for (let i = 0; i < q.length; i++) {
    let u = q[i];
    if (u == to) break;
    for (let v of [u + 1, u - 1, u + w, u - w])
      if (!(v in prev) && !solid(v % w, Math.floor(v / w))) {
        prev[v] = u;
        q.push(v);
      }
  }
  if (!(to in prev) || from == to) return b;
  while (prev[to] != from) to = prev[to];
  return pos(to % w, Math.floor(to / w));
}
function chase(a, b, v) {
  if (dist(a, b) < 3) {
    a.walk = false;
    return;
  }
  if (line(a, b) && dist(a, b) < 95) {
    let ox = a.x,
      oy = a.y;
    move(a, b.x - a.x, b.y - a.y, Math.min(v, dist(a, b)));
    if (dist(a, { x: ox, y: oy }) > 0) {
      a.angle = Math.atan2(a.y - oy, a.x - ox);
      return;
    }
  }
  let z = path(a, b),
    dx = z.x - a.x,
    dy = z.y - a.y;
  if (tile(a.x) != tile(z.x) && Math.abs(dy) > 2 && tile(a.y) == tile(z.y))
    dx = 0;
  if (tile(a.y) != tile(z.y) && Math.abs(dx) > 2 && tile(a.x) == tile(z.x))
    dy = 0;
  if (Math.hypot(dx, dy) > 1) a.angle = Math.atan2(dy, dx);
  move(a, dx, dy, Math.min(v, Math.hypot(dx, dy)));
}
function context() {
  if (underground)
    return near(loot) && !bonus
      ? "CACHE"
      : near(ladder) || near(pos(1, 3))
        ? "CLIMB"
        : "";
  let f = npcs.find((a) => !crew.includes(a.i) && near(a));
  if (f) return "JOIN " + f.id;
  if (!got && near(goal, 60)) return "COLLECT";
  if (near(exit, 54)) return "EXIT";
  let [dx, dy] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ][P.dir];
  if (map[tile(P.y) + dy]?.[tile(P.x) + dx] == 12) return "PUSH";
  return "";
}
function interact() {
  if (freeze > 0) return;
  let s = context();
  act = 0.32;
  if (s == "CACHE") {
    bonus = true;
    add(500);
    fx("get");
    say("SPARE CIRCUIT   +500");
  }
  if (s == "CLIMB") {
    let far = near(ladder);
    ({ map, w, h, P } = entry);
    if (far) P = pos(w - 2, 3);
    underground = false;
    inv = 2;
    trail = [];
    fx("hatch");
    crew.forEach((i) => Object.assign(npcs[i], P));
  }
  if (s == "PUSH") {
    let [dx, dy] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ][P.dir],
      x = tile(P.x) + dx,
      y = tile(P.y) + dy;
    if (
      !solid(x + dx, y + dy) &&
      [goal, exit, B, J, pos(w - 2, 3), ...npcs].every(
        (a) => dist(a, pos(x + dx, y + dy)) > 38,
      )
    ) {
      map[y][x] = 0;
      map[y + dy][x + dx] = 12;
      fx("metal");
    }
  }
  if (s.startsWith("JOIN")) {
    let i = ids.indexOf(s.slice(5));
    crew.push(i);
    driver ??= i;
    stats.recruits++;
    add(250);
    fx("join");
    say(ids[i] + " JOINED   /   " + skills[i], mint, 2.6, ids[i]);
  }
  if (s == "COLLECT") {
    got = true;
    add(500);
    fx("get");
    say(
      parts[L] +
        " SECURED   /   " +
        (crew.length ? "Go to KELUAR" : "Recruit a friend"),
    );
  }
  if (s == "EXIT") {
    if (!got || !crew.length) {
      say(!got ? "Find the gold component first" : "Recruit a friend first", R);
      return;
    }
    driver ??= crew[0];
    score += 1000 + 10 * Math.ceil(remaining);
    completed = L + 1;
    if (L == 4) {
      score += 5000;
      won = true;
    }
    scene("desk");
    fx("metal");
  }
}
function skill(i) {
  if (!crew.includes(i) || cool[i] > 0 || freeze > 0 || underground) return;
  cool[i] = [Infinity, 25, 22, 35, Infinity][i];
  stats.abilities++;
  add(100);
  fx(["time", "snore", "sing", "hatch", "drink"][i]);
  say(
    [
      "Bab-E!    ×2 TIME",
      "ZZZ...    SNORE DISTRACTION",
      "I got Coaching certificate!",
      "UNDERGROUND    /    E at either ladder",
      "Magnesium Time!    +30 SEC",
    ][i],
    i == 4 ? "#ff94ec" : Y,
    3,
    ids[i],
  );
  if (i == 0) remaining *= 2;
  if (i == 4) remaining += 30;
  if (i == 1 || i == 2) {
    noise = i;
    timer = i == 1 ? 9 : 7;
    B.state = "INVESTIGATE";
    alertTime = 0;
    J.ask = 0;
  }
  if (i == 3) {
    entry = { map, w, h, P };
    underground = true;
    w = 19;
    h = 7;
    map = Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) =>
        !x || !y || x == 18 || y == 6 || (x == 6 && y < 4) || (x == 12 && y > 2)
          ? 10
          : 0,
      ),
    );
    P = pos(1, 3);
    ladder = pos(17, 3);
    loot = pos(9, 4);
    trail = [];
  }
}
function alertBoss() {
  B.state = "PURSUE";
  B.target = { ...P };
  alertTime = 3 + L * 0.45;
  say("WARNING! ADR ALERTED", R);
  fx("warn");
}
const range = () => 215 + L * 36,
  angle = () => 0.55 + 0.055 * L;
function enemies(dt) {
  if (L) {
    J.rest = Math.max(0, (J.rest || 0) - dt);
    if (timer > 0 && dist(J, npcs[noise]) < 320) {
      chase(J, npcs[noise], 90 * dt);
      J.ask = 0;
    } else if (!J.rest && near(J, 88 + L * 5) && !hidden && inv <= 0) {
      J.ask = (J.ask || 0) + dt;
      J.walk = false;
      if (J.ask > 1.6 && J.ask < 2 && timer <= 0 && B.state != "PURSUE")
        alertBoss();
      if (J.ask >= 2) {
        J.rest = 5;
        J.ask = 0;
      }
    } else {
      J.ask = 0;
      if (!J.to || dist(J, J.to) < 10) {
        do {
          J.to =
            Math.random() < 0.12 * L
              ? { ...P }
              : pos(
                  1 + Math.floor(Math.random() * (w - 2)),
                  1 + Math.floor(Math.random() * (h - 2)),
                );
        } while (wall(J.to.x, J.to.y));
      }
      chase(J, J.to, (66 + L * 15) * dt);
    }
  }
  let d = dist(P, B),
    diff = Math.acos(Math.cos(Math.atan2(P.y - B.y, P.x - B.x) - B.angle)),
    seen =
      !hidden &&
      inv <= 0 &&
      line(B, P) &&
      (d < 42 || (d < range() * (duck ? 0.56 : 1) && diff < angle()));
  let speed = 60 + L * 14;
  if (timer > 0) {
    timer -= dt;
    chase(B, npcs[noise], speed * 1.45 * dt);
    if (timer <= 0) B.state = "RETURN";
    return;
  }
  if (seen && B.state != "PURSUE") {
    if (B.state != "SUSPICIOUS") {
      B.state = "SUSPICIOUS";
      alertTime = 0.7 - L * 0.1;
    }
    B.walk = false;
    alertTime -= dt;
    if (alertTime <= 0 || d < 35) alertBoss();
  } else if (B.state == "SUSPICIOUS") B.state = "RETURN";
  if (B.state == "PURSUE") {
    if (seen) {
      alertTime = 3;
      B.target = { ...P };
    } else alertTime -= dt;
    if (d < 39 && inv <= 0 && !hidden && line(P, B)) {
      freeze = 2.1;
      remaining -= 15;
      stats.caught++;
      add(-150);
      B.state = "TALK";
      say("−15 SECONDS", R, 2);
      fx("talk");
      return;
    }
    if (alertTime <= 0) {
      B.state = "RETURN";
      add(200);
      say("LOST ADR   +200", mint);
    } else chase(B, B.target, (140 + L * 22) * dt);
  } else if (B.state != "SUSPICIOUS") {
    let way = [
      pos(1, 5),
      pos(1, h - 2),
      pos(w - 2, h - 2),
      pos(w - 2, 1),
      pos(1, 1),
      pos(w - 2, 5),
    ][B.route];
    if (dist(way, B) < 12) {
      B.route = (B.route + 1) % 6;
      B.state = "PATROL";
    } else chase(B, way, speed * dt);
  }
}
function update(dt) {
  if (toast) toast.d -= dt;
  points = points.filter((a) => (a.d -= dt) > 0);
  if (freeze > 0) {
    freeze -= dt;
    if (freeze <= 0) {
      B.state = "RETURN";
      inv = 4;
    }
    return;
  }
  let before = Math.ceil(remaining);
  remaining -= dt;
  if (remaining <= 0) {
    remaining = 0;
    scene("score");
    return;
  }
  if (before != Math.ceil(remaining) && remaining < 10) fx("warn");
  cool = cool.map((v) => Math.max(0, v - dt));
  act -= dt;
  inv -= dt;
  let k = (a, b) => (held[a] || held[b] ? 1 : 0);
  duck = held.Space;
  run = held.ShiftLeft || held.ShiftRight;
  let x = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft") + (stick?.x || 0),
    y = k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp") + (stick?.y || 0);
  move(P, x, y, dt * (duck ? 83 : run ? 254 : 164));
  hidden =
    duck &&
    [
      [22, 0],
      [-22, 0],
      [0, 22],
      [0, -22],
    ].some(([x, y]) => wall(P.x + x, P.y + y));
  if (!underground) {
    if (!trail.length || dist(P, trail[0]) > 9) trail.unshift({ ...P });
    trail.length = Math.min(trail.length, 40);
    crew.forEach((i, j) => {
      let a = npcs[i],
        b = trail[Math.min(trail.length - 1, 4 + j * 5)];
      if (timer > 0 && i == noise) return;
      if (dist(a, b) > 8) chase(a, b, 270 * dt);
      else a.walk = false;
    });
    enemies(dt);
  }
  music(B.state == "PURSUE" && !underground ? "alarm" : "play");
}
