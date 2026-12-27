import { openDatabaseSync } from "expo-sqlite";
export function openChallenge(testing: boolean) {
  const db = openDatabaseSync(testing ? "toro-test.db" : "toro.db");
  db.execSync(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS challenge_state(id INTEGER PRIMARY KEY CHECK(id=1), mode TEXT NOT NULL CHECK(mode IN ('HOME','GYM')),level TEXT NOT NULL CHECK(level IN ('BEGINNER','INTERMEDIATE','ADVANCED')),current_day INTEGER NOT NULL CHECK(current_day BETWEEN 1 AND 45),started_at TEXT NOT NULL, completed_at TEXT);
CREATE TABLE IF NOT EXISTS day_logs(day_number INTEGER PRIMARY KEY CHECK(day_number BETWEEN 1 AND 45), date_completed TEXT UNIQUE,is_stamped INTEGER DEFAULT 0 CHECK(is_stamped IN(0,1)),rules_json TEXT DEFAULT '{}',weekly_tasks_json TEXT DEFAULT '{}',notes TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS workout_logs(id INTEGER PRIMARY KEY,day_number INTEGER,exercise_id TEXT,sets_done INTEGER,weight_kg REAL,reps_done INTEGER,created_at TEXT,UNIQUE(day_number,exercise_id));
CREATE TABLE IF NOT EXISTS progress_photos(id INTEGER PRIMARY KEY,milestone TEXT CHECK(milestone IN ('DAY_1','DAY_45')),angle TEXT CHECK(angle IN ('FRONT','SIDE','BACK')),local_uri TEXT,created_at TEXT,UNIQUE(milestone,angle));
CREATE TABLE IF NOT EXISTS reminder_settings(id INTEGER PRIMARY KEY,workout_time TEXT,reading_time TEXT,morning_goals_time TEXT,night_goals_time TEXT,enabled INTEGER);
INSERT OR IGNORE INTO reminder_settings VALUES(1,'07:00','20:00','06:30','21:00',0);
`);
  if (testing)
    db.execSync(
      "CREATE TABLE IF NOT EXISTS simulation(id INTEGER PRIMARY KEY CHECK(id=1),today TEXT NOT NULL)",
    );
  return db;
}
