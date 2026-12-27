# reto-del-toro
App mobile sencilla para llevar el control del reto de 45 del Toro.



# Toro 45 — App Android + Widget de Racha (Manual del Toro 2.0)

Aplicación móvil Android offline-first para llevar el control de **El Manual del Toro 2.0 (45 días)** de Chuy Almada, con **widget de pantalla de inicio tipo racha** que refleja el día actual (`1..45`), el estado de cumplimiento del día y acceso directo a la app.

## Instrucción para el agente (Codex)
Construye la aplicación completa y funcional siguiendo estrictamente este README.
- **No** agregues login, cuentas, backend, APIs externas ni sincronización en la nube.
- **No** agregues soporte ni widgets para iOS en esta v1.
- **No** inventes URLs externas para los videos del PDF; usa búsquedas en YouTube (`videoSearchQuery`) o enlaces seguros.
- Mantén el almacenamiento 100% local (`expo-sqlite` + almacenamiento local de archivos/preferencias).

---

## Stack Tecnológico (Cerrado)
- **Framework:** React Native + Expo (TypeScript)
- **Navegación:** Expo Router (o tabs/stack simple de 4–5 pantallas)
- **Base de datos local:** `expo-sqlite`
- **Estado rápido para el widget:** Almacenamiento clave-valor compartido accesible por el widget Android (`@react-native-async-storage/async-storage` / puente nativo según requiera el plugin)
- **Widget Android:** `react-native-android-widget`
- **Multimedia local / Fotos Día 1 y 45:** `expo-image-picker` + `expo-file-system`
- **Notificaciones locales:** `expo-notifications`
- **Builds:** EAS Build (`eas.json` con perfiles `development` y `preview` para APK Android)
- **Entorno:** Windows + VS Code + Git Bash

---

## Reglas del Reto (Lógica de Negocio Obligatoria)

### 1. Progresión secuencial sin saltos (45 días)
- El reto dura **45 días** (`current_day` de `1` a `45`).
- Si el usuario falta un día o no completa el checklist, **no se adelanta ni se compensa**: al regresar continúa exactamente en `current_day`.
- Al completar el Día 45, se desbloquea la pantalla de **Misión Cumplida** y el recordatorio del **Día 46** (mantener la disciplina).

### 2. Modalidad y Nivel
- Modalidad elegible en onboarding y editable en Ajustes: `HOME` (Casa) o `GYM` (Gimnasio). **No** se mezclan rutinas el mismo día.
- Nivel elegible: `BEGINNER` (Principiante), `INTERMEDIATE` (Intermedio) o `ADVANCED` (Avanzado). Define los rounds/series por defecto.

### 3. Bloqueo para tachar el día (`Tachar Día X`)
Un día **solo** puede marcarse como completado (`X` en el calendario de 45 días) si se cumplen **todos** estos requisitos:
1. **4 Reglas Base (no negociables todos los días):**
   - `zero_alcohol`: Cero alcohol
   - `daily_workout`: Ejercicio diario (con aviso previo de calentamiento obligatorio: `"Chuy Almada calentamiento"`)
   - `no_junk_food`: Cero comida chatarra
   - `daily_reading`: Lectura diaria (mínimo 10 páginas)
2. **Capa acumulativa de Tareas Semanales (se suman, NO reemplazan anteriores):**
   - Semana 1 (Días 1–7): Baños con agua helada (incomodidad voluntaria)
   - Semana 2 (Días 8–14): Meditación guiada (5–10 min)
   - Semana 3 (Días 15–21): Autocontrol (impulsos y uso consciente del celular / timers)
   - Semana 4 (Días 22–28): Escritura y reflexión diaria (5–10 min a mano + ejercicio *Tu dirección* de metas mañana/noche)
   - Semana 5 (Días 29–35): Orden personal y servicio (tender cama + depurar/donar en silencio)
   - Semana 6 (Días 36–45): Finanzas personales (registro de gastos y filtro de compras)
   > Regla de acumulación: en la Semana `W` (`W = Math.min(6, Math.ceil(current_day / 7))`), el checklist exige las tareas semanales de `1..W`.

### 4. Rutinas (Bloques I, II y III — Casa y Gym)
- **Bloque I (Semanas 1–2 / Días 1–14):** ciclo cíclico Días 1–7 (`Upper Body / Pecho+Tríceps`, `Pierna / Espalda+Bíceps`, `Abdomen / Pierna`, `Cardio / Cardio+Abdomen`, `Upper Body / Pecho+Tríceps Biseries`, `Pierna / Espalda+Hombro`, `Abdomen / Pierna`).
- **Bloque II (Semanas 3–4 / Días 15–28):** ciclo cíclico Días 1–7 con progresión y biseries.
- **Bloque III (Semanas 5–6 / Días 29–45):** ciclo cíclico Días 1–7 con bloques **Toro Sorpresa / Finalizadores** (AMRAP, plancha con penalización de burpees, escalera de sentadillas + wall sit) y en el **Día 7 del Bloque III** la prueba final *"Ruge la bestia"*.
- Incluir **cronómetro de descansos** (entre ejercicios/series y entre rounds) y registro opcional de peso/reps por ejercicio (para ajustar carga en Gym).

### 5. Evidencia Fotográfica (Día 1 y Día 45)
- Checklist y guardado local de 3 fotos para **Día 1** (`front`, `side`, `back`) y 3 fotos para **Día 45** (`front`, `side`, `back`), con vista comparativa lado a lado.

### 6. Sección Opcional de Suplementación
- Vista informativa secundaria claramente etiquetada como **no obligatoria** (creatina, proteína, glutamina, pre-entreno).

---

## Modelo de Datos (`expo-sqlite`)
- `challenge_state`: `id`, `mode` (`HOME` | `GYM`), `level` (`BEGINNER` | `INTERMEDIATE` | `ADVANCED`), `current_day` (`1..45`), `started_at`, `completed_at`.
- `day_logs`: `day_number` (`1..45` UNIQUE), `date_completed` (`YYYY-MM-DD` | null), `is_stamped` (0/1), `rules_json` (4 reglas base), `weekly_tasks_json` (cumplimiento de tareas `1..W`), `notes`.
- `workout_logs`: `id`, `day_number`, `exercise_id`, `sets_done`, `weight_kg`, `reps_done`, `created_at`.
- `progress_photos`: `id`, `milestone` (`DAY_1` | `DAY_45`), `angle` (`FRONT` | `SIDE` | `BACK`), `local_uri`, `created_at`.
- `reminder_settings`: `id`, `workout_time`, `reading_time`, `morning_goals_time`, `night_goals_time`, `enabled`.

### Estado Rápido del Widget
```json
{
  "current_day": 1,
  "streak_count": 0,
  "last_completed_date": null,
  "day_stamped_today": false,
  "pending_checks_count": 5,
  "week_number": 1
}

---

## Estructura de carpetas sugerida

/
├── app/
│   ├── index.tsx                 # Hoy: racha/Día X de 45, 4 reglas, tareas acumulativas, botón Tachar Día
│   ├── routine.tsx               # Rutina del día (Casa/Gym, Bloque I-III), timer descansos y registro
│   ├── calendar.tsx              # Cuadrícula 45 días (X) + fotos Día 1 / Día 45
│   ├── supplements.tsx           # Suplementación opcional (no obligatoria)
│   └── settings.tsx              # Modo Casa/Gym, nivel, recordatorios locales y reset seguro
├── src/
│   ├── data/
│   │   ├── rules.ts              # 4 reglas base + 6 tareas semanales acumulativas
│   │   └── routines.ts           # Dataset local Casa y Gym (Bloques I, II, III + finalizadores)
│   ├── db/
│   │   ├── database.ts
│   │   └── challengeRepo.ts
│   ├── domain/
│   │   └── challengeEngine.ts    # Cálculo de semana, bloqueo de tachado, no-salto y racha
│   ├── storage/
│   │   └── widgetSync.ts
│   ├── notifications/
│   │   └── schedulers.ts
│   └── widget/
│       ├── ToroStreakWidget.tsx
│       └── widgetTaskHandler.ts
├── app.json
├── eas.json
└── package.json

