import { openChallenge } from "./database";
import { routine } from "../data/routines";
const amrapId = "HOME-AMRAP";
import { base, type Mode, type Level } from "../data/rules";
import {
  localDate,
  checks,
  canStamp,
  nextDay,
  week,
  pending,
  streak,
  type Marks,
} from "../domain/challengeEngine";
type State = {
  mode: Mode;
  level: Level;
  current_day: number;
  completed_at: string | null;
};
type Log = {
  is_stamped: number;
  date_completed: string | null;
  rules_json: string;
  weekly_tasks_json: string;
  notes: string;
};
export type Exercise = {
  exercise_id: string;
  sets_done: number | null;
  weight_kg: number | null;
  reps_done: number | null;
};
export type Photo = {
  milestone: "DAY_1" | "DAY_45";
  angle: "FRONT" | "SIDE" | "BACK";
  local_uri: string;
};
export type Reminders = {
  workout_time: string;
  reading_time: string;
  morning_goals_time: string;
  night_goals_time: string;
  enabled: number;
};
function createRepo(testing: boolean) {
  const db = openChallenge(testing);
  function todayDate() {
    return testing
      ? db.getFirstSync<{ today: string }>("SELECT today FROM simulation")!
          .today
      : localDate();
  }
  const now = () =>
    testing
      ? new Date(todayDate() + "T12:00:00").toISOString()
      : new Date().toISOString();
  function advance() {
    if (!testing) throw Error("Solo disponible en modo de pruebas.");
    db.withTransactionSync(() => {
      const m = read();
      if (
        !m?.row.is_stamped ||
        m.state.completed_at ||
        !m.widget.day_stamped_today
      )
        throw Error("Tacha el día actual antes de avanzar.");
      db.runSync("UPDATE simulation SET today=date(today,'+1 day')");
      read();
    });
  }

  function log(day: number) {
    db.runSync("INSERT OR IGNORE INTO day_logs(day_number) VALUES(?)", day);
    return db.getFirstSync<Log>(
      "SELECT * FROM day_logs WHERE day_number=?",
      day,
    )!;
  }
  function read() {
    const state = db.getFirstSync<State>("SELECT * FROM challenge_state");
    if (!state) return null;
    const today = todayDate();
    const day = nextDay(
      state.current_day,
      log(state.current_day).date_completed,
      today,
    );
    if (day !== state.current_day) {
      db.runSync("UPDATE challenge_state SET current_day=?", day);
      state.current_day = day;
    }
    const row = log(day);
    const marks: Marks = {
      ...JSON.parse(row.rules_json),
      ...JSON.parse(row.weekly_tasks_json),
    };
    const history = db.getAllSync<{
      day_number: number;
      date_completed: string;
      laps: number | null;
    }>(
      "SELECT d.day_number,d.date_completed,w.sets_done AS laps FROM day_logs d LEFT JOIN workout_logs w ON w.day_number=d.day_number AND w.exercise_id=? WHERE d.is_stamped=1 ORDER BY d.day_number DESC",
      amrapId,
    );
    const dates = history.map((h) => h.date_completed);
    const widget = {
      current_day: day,
      week_number: week(day),
      streak_count: streak(dates, today),
      last_completed_date: dates[0] ?? null,
      day_stamped_today: dates[0] === today,
      pending_checks_count: pending(day, marks),
    };
    return {
      testing,
      state,
      day,
      today,
      row,
      marks,
      history,
      laps:
        db.getFirstSync<{ sets_done: number }>(
          "SELECT sets_done FROM workout_logs WHERE day_number=? AND exercise_id=?",
          day,
          amrapId,
        )?.sets_done ?? 0,
      widget,
      locked: !!row.is_stamped || (!!dates[0] && dates[0] >= today),
      exercises: db.getAllSync<Exercise>(
        "SELECT * FROM workout_logs WHERE day_number=?",
        day,
      ),
      photos: db.getAllSync<Photo>("SELECT * FROM progress_photos"),
      reminders: db.getFirstSync<Reminders>("SELECT * FROM reminder_settings")!,
    };
  }

  function configure(mode: Mode, level: Level) {
    const m = read();
    if (!m) {
      if (testing)
        db.runSync(
          "INSERT OR REPLACE INTO simulation VALUES(1,?)",
          localDate(),
        );
      db.runSync(
        "INSERT INTO challenge_state VALUES(1,?,?,1,?,NULL)",
        mode,
        level,
        now(),
      );
    } else {
      if (
        m.state.mode !== mode &&
        (m.marks.daily_workout || m.exercises.length)
      )
        throw Error("La modalidad queda fija hasta el próximo día.");
      db.runSync("UPDATE challenge_state SET mode=?,level=?", mode, level);
    }
  }
  function editable(day: number) {
    const m = read();
    if (!m || m.day !== day || m.locked) throw Error("El día ya está cerrado.");
    return m;
  }
  function toggle(day: number, id: string) {
    const { marks } = editable(day);
    marks[id] = !marks[id];
    const group = (basic: boolean) =>
      JSON.stringify(
        Object.fromEntries(
          checks(day)
            .filter(([key]) => key in base === basic)
            .map(([key]) => [key, !!marks[key]]),
        ),
      );
    db.runSync(
      "UPDATE day_logs SET rules_json=?,weekly_tasks_json=? WHERE day_number=?",
      group(true),
      group(false),
      day,
    );
  }
  function stamp(day: number) {
    db.withTransactionSync(() => {
      const m = editable(day);
      if (!canStamp(day, m.marks, m.widget.last_completed_date, m.today))
        throw Error("Aún quedan tareas.");
      db.runSync(
        "UPDATE day_logs SET is_stamped=1,date_completed=? WHERE day_number=?",
        m.today,
        day,
      );
      if (day === 45)
        db.runSync("UPDATE challenge_state SET completed_at=?", now());
    });
  }
  function exercise(day: number, e: Exercise) {
    const m = editable(day);
    if (!e.exercise_id.startsWith(m.state.mode + "-"))
      throw Error("La modalidad cambió.");
    db.runSync(
      "INSERT OR REPLACE INTO workout_logs(day_number,exercise_id,sets_done,weight_kg,reps_done,created_at) VALUES(?,?,?,?,?,?)",
      day,
      e.exercise_id,
      e.sets_done,
      e.weight_kg,
      e.reps_done,
      now(),
    );
  }
  function changeLaps(day: number, delta: 1 | -1) {
    db.withTransactionSync(() => {
      const m = editable(day);
      if (!routine(day, m.state.mode, m.state.level).amrap)
        throw Error("Hoy no hay AMRAP.");
      exercise(day, {
        exercise_id: amrapId,
        sets_done: Math.max(0, m.laps + delta),
        weight_kg: null,
        reps_done: null,
      });
    });
  }
  function photo(p: Photo) {
    const m = read();
    if (!m || p.milestone !== "DAY_" + m.day)
      throw Error("Foto fuera del hito actual.");
    db.runSync(
      "INSERT OR REPLACE INTO progress_photos(milestone,angle,local_uri,created_at) VALUES(?,?,?,?)",
      p.milestone,
      p.angle,
      p.local_uri,
      now(),
    );
  }
  function preferences(r: Reminders) {
    db.runSync(
      "UPDATE reminder_settings SET workout_time=?,reading_time=?,morning_goals_time=?,night_goals_time=?,enabled=?",
      r.workout_time,
      r.reading_time,
      r.morning_goals_time,
      r.night_goals_time,
      r.enabled,
    );
  }
  function reset() {
    db.withTransactionSync(() =>
      db.execSync(
        "DELETE FROM challenge_state; DELETE FROM workout_logs; DELETE FROM day_logs; DELETE FROM progress_photos; UPDATE reminder_settings SET enabled=0,workout_time='07:00',reading_time='20:00',morning_goals_time='06:30',night_goals_time='21:00';",
      ),
    );
  }
  return {
    read,
    configure,
    toggle,
    stamp,
    exercise,
    changeLaps,
    photo,
    preferences,
    reset,
    advance,
  };
}
export const real = createRepo(false);
export const {
  read,
  configure,
  toggle,
  stamp,
  exercise,
  photo,
  preferences,
  reset,
} = real;
export type Model = NonNullable<ReturnType<typeof read>>;
let sandbox: typeof real | undefined;
export function repository(testing: boolean) {
  if (!testing) return real;
  return (sandbox ??= createRepo(true));
}
