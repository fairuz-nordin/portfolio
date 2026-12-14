const canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d"),
  input = document.querySelector("input"),
  A = {},
  sounds = {},
  paths = {},
  C = "#56f6ff",
  Y = "#ffda46",
  R = "#ff526e",
  W = "#f4fcff",
  D = "#07152d",
  mint = "#69ffb3";
let mode = "loading",
  t = 0,
  clock = 0,
  last = 0,
  buttons = [],
  held = {},
  stick = null,
  touch = matchMedia("(pointer:coarse)").matches,
  sound = true,
  ac,
  track,
  current,
  progress = 0,
  selection = 0,
  card = 0,
  hover = -1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  box = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  },
  pic = (id, ...a) => g.drawImage(A[id], ...a);
function label(s, x, y, size = 18, color = W, align = "center", max = 950) {
  g.font = "900 " + size + "px Arial,sans-serif";
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(s, x, y, max);
}
function panel(x, y, w, h, k = "#325986", bg = "#07152df5") {
  box(x, y, w, h, k);
  box(x + 2, y + 2, w - 4, h - 4, bg);
}
function btn(s, x, y, w, h, fn, on = false, size = 18) {
  let hot = on || hover == buttons.length;
  panel(x, y, w, h, hot ? Y : "#40719b", hot ? Y : "#10274af5");
  label(s, x + w / 2, y + h / 2 + 1, size, hot ? D : W, "center", w - 8);
  buttons.push({ x, y, w, h, fn });
}
function glow(x, y, s, k) {
  let grad = g.createRadialGradient(x, y, 0, x, y, s);
  grad.addColorStop(0, k);
  grad.addColorStop(1, "transparent");
  box(x - s, y - s, s * 2, s * 2, grad);
}
function scene(s) {
  mode = s;
  t = 0;
  hover = -1;
  buttons = [];
  selection = 0;
  held = {};
  stick = null;
  input.style.display = s == "score" ? "block" : "none";
  if (s == "score") input.value = "";
  music(
    { title: "title", play: "play", lunch: "lunch", final: "end", score: null }[
      s
    ],
  );
  if (s == "score") fx(won ? "join" : "over");
}
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    for (let [k, v] of Object.entries(sounds))
      ac.decodeAudioData(v, (b) => {
        sounds[k] = b;
        if (track == k) music(k);
      });
  }
  ac.resume();
  music(track);
}
function fx(k, loop = false) {
  if (!sound || !ac || !sounds[k]?.duration) return;
  let a = ac.createBufferSource(),
    v = ac.createGain();
  a.buffer = sounds[k];
  a.loop = loop;
  v.gain.value = loop ? 0.26 : 0.7;
  a.connect(v).connect(ac.destination);
  a.start();
  return a;
}
function music(k) {
  if (track == k && current && sound) return;
  current?.stop();
  track = k;
  current = k && fx(k, true);
}
function mute() {
  sound = !sound;
  music(track);
}
async function load() {
  for (let id of ids) {
    paths[id] = "characters/" + id + ".png";
    for (let suffix of ["-faces", "-portrait"])
      paths[id + suffix] = "characters/" + id + suffix + ".webp";
  }
  for (let i = 0; i < 5; i++) {
    paths["car" + i] = "vehicles/" + ids[i] + ".png";
    paths["suit" + i] = "items/suit" + (i + 1) + ".png";
  }
  for (let k of ["bg0", "bg1", "bg2", "bg3", "title"])
    paths[k] = "cutscenes/" + k + ".webp";
  paths.parts = "items/components.png";
  paths.effects = "ui/effects.png";
  paths.tiles = "environments/office.png";
  paths.logo = "ui/logo.png";
  let files = Object.entries(paths).map(async ([k, path]) => {
    let im = (A[k] = new Image());
    im.src = "assets/" + path;
    await im.decode();
    progress++;
  });
  for (let k of "title play alarm lunch end over get join time metal snore sing hatch drink warn talk fly".split(
    " ",
  ))
    files.push(
      fetch("assets/audio/" + k + ".wav")
        .then((r) => r.arrayBuffer())
        .then((v) => (sounds[k] = v))
        .catch(() => {})
        .finally(() => progress++),
    );
  await Promise.all(files);
  scene("title");
}
