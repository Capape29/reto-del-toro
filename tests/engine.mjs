import test from "node:test";
import assert from "node:assert/strict";
import {
  checks,
  week,
  nextDay,
  canStamp,
  streak,
} from "../src/domain/challengeEngine.ts";
import { routine } from "../src/data/routines.ts";
test("Ejercicios por tiempo, remo, AMRAP y enlaces del PDF", () => {
  const home = (d) => routine(d, "HOME", "BEGINNER");
  assert.equal(home(1).exercises[1].target, "15");
  assert.equal(home(1).exercises[1].seconds, 0);
  assert.equal(home(3).exercises[4].seconds, 40);
  assert.equal(home(20).exercises[5].seconds, 45);
  const links = new Set();
  for (let d = 1; d <= 45; d++) {
    assert.equal(home(d).amrap, [30, 32, 33, 37, 39, 40, 44].includes(d));
    if (home(d).amrap) assert.equal(home(d).finishSeconds, 300);
    for (const r of [home(d), routine(d, "GYM", "ADVANCED")]) {
      if (r.finalVideo) assert.equal(r.demo, null);
      else {
        assert.match(r.demo, /^https:\/\/vimeo\.com\/\d+\//);
        links.add(r.demo);
      }
    }
  }
  assert.equal(links.size, 41);
});
test("Cada tarea es obligatoria y acumulativa en los 45 días", () => {
  for (let day = 1; day <= 45; day++) {
    const ids = checks(day).map(([id]) => id);
    assert.equal(
      ids.length,
      5 + [8, 15, 22, 29, 36].filter((n) => day >= n).length,
    );
    assert.equal(week(day), ids.length - 4);
    const marks = Object.fromEntries(ids.map((id) => [id, true]));
    assert.ok(canStamp(day, marks, null, "2026-01-01"));
    assert.ok(!canStamp(day, marks, "2026-01-01", "2026-01-01"));
    for (const id of ids)
      assert.ok(!canStamp(day, { ...marks, [id]: false }, null, "2026-01-01"));
  }
});
test("Sin saltos ni compensaciones", () => {
  assert.equal(nextDay(6, null, "2026-02-01"), 6);
  assert.equal(nextDay(6, "2026-01-01", "2026-02-01"), 7);
  assert.equal(nextDay(45, "2026-01-01", "2026-02-01"), 45);
  assert.equal(streak(["2026-01-01", "2025-12-31"], "2026-01-02"), 2);
  assert.equal(streak(["2026-01-01"], "2026-01-03"), 0);
});
test("90 rutinas y finalizadores", () => {
  for (const mode of ["HOME", "GYM"])
    for (let d = 1; d <= 45; d++) {
      const r = routine(d, mode, "BEGINNER");
      assert.equal(r.block, d <= 14 ? "I" : d <= 28 ? "II" : "III");
      assert.equal(
        !!r.finish,
        d >= 29 && (mode === "HOME" || [3, 7].includes(r.cycle)),
      );
      assert.equal(r.cycle, ((d - 1) % 7) + 1);
      assert.ok(r.exercises.every((e) => e.id.startsWith(mode)));
      if (d === 35 || d === 42)
        assert.match(
          r.finish,
          mode === "HOME" ? /Ruge la bestia.*38/ : /Escalera.*60/,
        );
    }
});
test("Tablas del manual · 270 combinaciones de día, nivel y modalidad", () => {
  const counts = [
    [7, 7, 7, 7, 7, 7, 7],
    [7, 7, 7, 7, 7, 7, 7],
    [7, 7, 7, 7, 7, 7, 0],
    [6, 6, 7, 7, 6, 6, 7],
    [7, 6, 7, 7, 8, 8, 7],
    [7, 7, 7, 7, 8, 8, 7],
  ];
  for (const mode of ["HOME", "GYM"])
    for (let d = 1; d <= 45; d++) {
      const gym = mode === "GYM",
        slot = (d - 1) % 7,
        b = d < 15 ? 0 : d < 29 ? 1 : 2;
      for (const [i, level] of [
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED",
      ].entries()) {
        const r = routine(d, mode, level);
        assert.equal(r.exercises.length, counts[b + (gym ? 3 : 0)][slot]);
        assert.ok(r.exercises.every((e) => e.name && e.target));
        assert.equal(
          new Set(r.exercises.map((e) => e.id)).size,
          r.exercises.length,
        );
        assert.equal(r.paired, gym && [4, 5].includes(slot));
        assert.equal(!!r.cardio, gym && slot === 3);
        assert.equal(
          r.rounds,
          r.finalVideo ? 0 : gym && slot !== 3 ? [3, 4, 4][i] : i + 2,
        );
        assert.deepEqual(
          r.rest,
          !gym || slot === 3
            ? [15, 20, 60, 90]
            : slot === 6
              ? [75, 90]
              : b === 2 && [4, 5].includes(slot)
                ? [60]
                : [60, 75],
        );
      }
    }
  assert.match(routine(31, "HOME", "BEGINNER").finish, /6 min.*10 burpees/);
  assert.match(routine(31, "GYM", "BEGINNER").finish, /100 sentadillas/);
});
