import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { checks } from "../src/domain/challengeEngine.ts";

// Exercise the repository SQL with the same synchronous API as expo-sqlite.
globalThis.openDatabaseSync = () => {
  const sqlite = new DatabaseSync(":memory:");
  return {
    execSync: (q) => sqlite.exec(q),
    runSync: (q, ...args) => sqlite.prepare(q).run(...args),
    getFirstSync: (q, ...args) => sqlite.prepare(q).get(...args) ?? null,
    getAllSync: (q, ...args) => sqlite.prepare(q).all(...args),
    withTransactionSync: (fn) => {
      sqlite.exec("BEGIN");
      try {
        fn();
        sqlite.exec("COMMIT");
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
};
registerHooks({
  resolve(spec, ctx, next) {
    if (
      ["expo-file-system", "expo-document-picker", "expo-sharing"].includes(
        spec,
      )
    )
      return {
        shortCircuit: true,
        url: new URL("./support/backupFiles.mjs", import.meta.url).href,
      };
    if (spec === "expo-sqlite")
      return {
        shortCircuit: true,
        url: "data:text/javascript,export const openDatabaseSync=globalThis.openDatabaseSync",
      };
    return next(
      spec.startsWith(".") && !/\.(ts|mjs)$/.test(spec) ? spec + ".ts" : spec,
      ctx,
    );
  },
});
const repo = await import("../src/db/challengeRepo.ts");
test("Archivo .toro45 · ciclo completo, cancelación, corrupción y reversión SQL", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2027, 0, 1, 12) });
  const { files } = await import("./support/backupFiles.mjs");
  const { exportBackup, importBackup } =
    await import("../src/storage/backup.ts");
  repo.reset();
  try {
    repo.configure("GYM", "ADVANCED");
    const image = Buffer.alloc(600001, 137);
    files.set("doc/one.jpg", image);
    repo.photo({
      milestone: "DAY_1",
      angle: "FRONT",
      local_uri: "doc/one.jpg",
    });
    repo.exercise(1, {
      exercise_id: "GYM-Extensión",
      sets_done: 2,
      reps_done: 10,
      weight_kg: 3.5,
    });
    repo.preferences({
      ...repo.read().reminders,
      enabled: 1,
      reading_time: "21:15",
    });
    for (const [key] of checks(1)) repo.toggle(1, key);
    repo.stamp(1);
    t.mock.timers.tick(86400000);
    repo.toggle(2, "daily_reading");
    await exportBackup();
    const copy = Buffer.from(files.get("copy"));
    repo.reset();
    files.delete("doc/one.jpg");
    repo.configure("HOME", "BEGINNER");
    const original = repo.read();
    assert.equal(await importBackup(async () => false), false);
    files.set("copy", copy.subarray(0, copy.length - 1));
    await assert.rejects(importBackup(async () => true));
    files.set("copy", Buffer.from(copy));
    files.get("copy")[copy.length - 1] ^= 1;
    await assert.rejects(importBackup(async () => true));
    assert.deepEqual(repo.read(), original);
    files.set("copy", copy);
    await importBackup(async (data) => {
      const duplicate = {
        ...data,
        workouts: [...data.workouts, ...data.workouts],
      };
      assert.throws(() => repo.real.restore(duplicate, ["doc/photo.jpg"]));
      assert.deepEqual(repo.read(), original);
      return true;
    });
    const restored = repo.read();
    assert.equal(restored.day, 2);
    assert.equal(restored.marks.daily_reading, true);
    assert.equal(restored.history.length, 1);
    assert.equal(restored.reminders.reading_time, "21:15");
    assert.equal(restored.state.mode, "GYM");
    assert.equal(repo.real.snapshot().workouts[0].exercise_id, "GYM-Extensión");
    assert.deepEqual(files.get(restored.photos[0].local_uri), image);
    assert.equal(files.has("cache/picked"), false);
  } finally {
    repo.reset();
    files.clear();
  }
});
test("AMRAP · vueltas persistentes, corrección y consulta al cerrar el día", () => {
  const sim = repo.repository(true);
  sim.reset();
  try {
    sim.configure("HOME", "BEGINNER");
    assert.throws(() => sim.changeLaps(1, 1));
    for (let day = 1; day <= 30; day++) {
      if (day === 30) {
        sim.changeLaps(day, -1);
        assert.equal(sim.read().laps, 0);
        sim.changeLaps(day, 1);
        sim.changeLaps(day, 1);
        sim.changeLaps(day, -1);
        assert.equal(sim.read().laps, 1);
      }
      for (const [id] of checks(day)) sim.toggle(day, id);
      sim.stamp(day);
      assert.throws(() => sim.changeLaps(day, 1));
      sim.advance();
    }
    assert.equal(sim.read().history[0].laps, 1);
    assert.equal(sim.read().laps, 0);
  } finally {
    sim.reset();
  }
});
test("Cambios rápidos de fecha, retroceso en día 5 y recuperación sin reset", (t) => {
  const date = (d) => new Date(2026, 11, 27 + d, 12).getTime();
  t.mock.timers.enable({ apis: ["Date"], now: date(0) });
  repo.reset();
  try {
    repo.configure("HOME", "BEGINNER");
    for (let day = 1; day <= 6; day++) {
      t.mock.timers.setTime(date(day - 1));
      assert.equal(repo.read().day, day);
      assert.equal(repo.read().locked, false);
      if (day === 5) {
        t.mock.timers.setTime(date(0));
        assert.equal(repo.read().locked, true);
        assert.equal(repo.read().row.is_stamped, 0);
        assert.throws(() => repo.toggle(day, "daily_workout"));
        t.mock.timers.setTime(date(3));
        assert.equal(repo.read().locked, true);
        t.mock.timers.setTime(date(4));
        assert.equal(repo.read().locked, false);
      }
      for (const [id] of checks(day)) repo.toggle(day, id);
      repo.stamp(day);
      assert.equal(repo.read().locked, true);
      assert.equal(repo.read().history.length, day);
    }
  } finally {
    repo.reset();
  }
});
test("SQLite · 45 días, bloqueo, fotos, entrenamiento, cierre y reinicio", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 0, 1, 12) });
  repo.configure("GYM", "ADVANCED");
  repo.exercise(1, {
    exercise_id: "GYM-Press",
    weight_kg: 15,
    sets_done: 2,
    reps_done: 10,
  });
  assert.throws(() => repo.configure("HOME", "BEGINNER"));
  repo.photo({ milestone: "DAY_1", angle: "SIDE", local_uri: "file:///test" });
  assert.equal(repo.read().photos.length, 1);
  for (let d = 1; d <= 45; d++) {
    assert.equal(repo.read().day, d);
    assert.throws(() => repo.stamp(d));
    for (const [key] of checks(d)) repo.toggle(d, key);
    repo.stamp(d);
    assert.throws(() => repo.stamp(d));
    assert.equal(repo.read().widget.streak_count, d);
    t.mock.timers.tick(86400000);
  }
  assert.ok(repo.read().state.completed_at);
  assert.equal(repo.read().history.length, 45);
  assert.equal(repo.read().day, 45);
  repo.reset();
  assert.equal(repo.read(), null);
  repo.configure("HOME", "BEGINNER");
  assert.equal(
    repo.read().photos.length +
      repo.read().history.length +
      repo.read().exercises.length,
    0,
  );
});
test("Simulación aislada de 45 días con reloj fijo y reinicio independiente", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 30, 14) });
  repo.reset();
  repo.configure("HOME", "BEGINNER");
  repo.toggle(1, "zero_alcohol");
  const original = repo.read();
  const sim = repo.repository(true);
  sim.configure("GYM", "ADVANCED");
  assert.throws(() => repo.real.advance());
  assert.equal(sim.read().marks.zero_alcohol, undefined);
  sim.photo({
    milestone: "DAY_1",
    angle: "SIDE",
    local_uri: "file:///practice",
  });
  for (let d = 1; d <= 45; d++) {
    assert.throws(() => sim.advance());
    assert.equal(sim.read().day, d);
    for (const [id] of checks(d)) sim.toggle(d, id);
    assert.throws(() => sim.advance());
    sim.stamp(d);
    assert.equal(sim.read().widget.streak_count, d);
    if (d < 45) sim.advance();
  }
  assert.throws(() => sim.advance());
  assert.equal(repo.repository(true).read().today, "2027-02-12");
  assert.ok(sim.read().state.completed_at);
  assert.deepEqual(repo.read(), original);
  sim.reset();
  assert.equal(sim.read(), null);
  assert.deepEqual(repo.read(), original);
  repo.reset();
});
