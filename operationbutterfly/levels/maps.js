const levels = [
    "THE HARNESS",
    "THE FRAME",
    "THE PANELS",
    "THE RETRACTORS",
    "POWER ON",
  ],
  parts = ["HARNESS", "WING FRAME", "WING PANELS", "RETRACTORS", "POWER CORE"];
const ids = ["FRZ", "AZR", "ADU", "ZUL", "FIO", "HFZ", "ADR", "JOE"],
  skills = [
    "TIME ×2",
    "SNORE DISTRACTION",
    "NOISE BLAST",
    "UNDERGROUND ROUTE",
    "MAGNESIUM TIME",
    "THE BUTTERFLY",
    "OFFICE SCAN",
    "ALERT ADR",
  ],
  help = [
    "Double the remaining time. Once per floor.",
    "Send ADR to investigate a very loud nap.",
    "Distract ADR with a coaching solo.",
    "Open a tunnel. Use the far ladder to cross the floor.",
    "Recover 30 seconds with a purple drink. Once per floor.",
    "Build the suit and make it to lunch.",
    "Avoid the scan. A conversation costs 15 seconds.",
    "Move away before the question becomes an alert.",
  ];
function floorPlan(n) {
  let w = 21 + 2 * n,
    h = 13 + 2 * Math.floor(n / 2),
    m = Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) =>
        x * y == 0 || x == w - 1 || y == h - 1 ? 1 : 0,
      ),
    );
  for (let y = 3; y < h - 2; y += 4)
    for (let x = 3; x < w - 2; x += 5) {
      let z = (x * 3 + y + n) % 7;
      for (let j = 0; j < 3 && x + j < w - 1; j++) {
        m[y][x + j] =
          z == 0
            ? 3
            : z == 2 && n
              ? [5, 9, 6][j]
              : z == 4 && n >= 2
                ? 7
                : j == 0
                  ? 1
                  : 2;
        if (n > 0 && z % 2 == 1) m[y + 1][x + j] = z == 1 ? 3 : j == 2 ? 4 : 1;
      }
      m[y - 1][x] = [4, 8, 4, 7, 14, 4, 13][z];
      if (n >= 2 && x + 2 < w - 1) m[y + 1][x + 2] = 12;
    }
  for (let i = 0; i < n; i++) {
    let x = 5 + i * 5,
      y = i % 2 ? 4 : 8;
    for (let j = 0; j < 3; j++) m[y + j][x] = i % 2 ? 3 : 7;
  }
  m[1][w - 3] = 11;
  m[1][w - 4] = 13;
  for (let y = 2; y < h - 1; y++) m[y][w - 2] = 0;
  // Stagger the upper aisle entrances. A service passage bypasses these dividers.
  for (let i = 0; i < n + 1; i++) {
    let x = 6 + i * 4;
    for (let y = 1; y <= 2 + (i % 2) * 2; y++) m[y][x] = i % 2 ? 3 : 7;
    m[i % 2 ? 5 : 3][x] = 0;
  }
  if (n >= 2) {
    for (let x = w - 7; x < w - 2; x++) m[h - 5][x] = x == w - 5 ? 0 : 3;
  }
  let slots = [
    [4, 1],
    [2, h - 2],
    [w - 2, h - 2],
    [Math.floor(w / 2), 1],
    [Math.floor(w / 2), h - 2],
  ];
  let part = [
    [w - 3, 5],
    [w - 2, h - 3],
    [w - 5, 5],
    [w - 2, h - 4],
    [w - 6, h - 3],
  ][n];
  for (let [x, y] of [...slots, part, [w - 2, 1]]) m[y][x] = 0;
  return { w, h, m, slots, part };
}
