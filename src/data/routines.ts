import type { Mode, Level } from "./rules.ts";
import { tables } from "./manual.ts";
import { videos } from "./videos.ts";

const home = [
  "Tren superior",
  "Pierna",
  "Abdomen",
  "Cardio",
  "Tren superior",
  "Pierna",
  "Abdomen",
];
const gym = [
  "Pecho + tríceps",
  "Espalda + bíceps",
  "Pierna completa",
  "Cardio + abdomen",
  "Pecho + tríceps",
  "Espalda + hombro",
  "Pierna completa",
];
const surprise = [
  "Salta la cuerda durante 10 minutos.",
  "AMRAP de 5 min · 20 sentadillas, 20 desplantes (10 por pierna) y 20 jumping jacks por vuelta.",
  "Plancha durante 6 min. Acumula 10 burpees por cada pausa o fallo y hazlos todos al terminar.",
  "AMRAP de 5 min · 10 sprawls, 20 sentadillas sin peso y 30 mountain climbers por vuelta.",
  "AMRAP de 5 min · 10 flexiones cerradas, 20 fondos en silla y 30 s de plancha por vuelta.",
  "Reto de 7 min · wall sit 1 min, 30 sentadillas, wall sit 1 min y 30 desplantes (15 por pierna).",
  "Ruge la bestia · 38 minutos de abdomen y cardio intenso.",
];
const gymFinish: Record<number, string> = {
  3: "10 series de 10 sentadillas con peso corporal. Descansa 10 s entre series. Total de 100 sentadillas.",
  7: "Escalera de sentadillas · 20, 15, 10 y 5. Después de cada tramo haz 60 s de wall sit.",
};
export function routine(day: number, mode: Mode, level: Level) {
  const b = Math.min(2, Math.floor((day - 1) / 14)),
    i = (day - 1) % 7;
  const house = mode === "HOME",
    circuit = house || i === 3,
    paired = !house && (i === 4 || i === 5);
  const index = house ? b : b + 3;
  const finalVideo = house && b === 2 && i === 6;
  const rounds = circuit
    ? { BEGINNER: 2, INTERMEDIATE: 3, ADVANCED: 4 }[level]
    : { BEGINNER: 3, INTERMEDIATE: 4, ADVANCED: 4 }[level];
  const rest = circuit
    ? [15, 20, 60, 90]
    : i === 6
      ? [75, 90]
      : paired && b === 2
        ? [60]
        : [60, 75];
  return {
    title: house ? home[i] : i === 5 && b > 0 ? "Espalda + bíceps" : gym[i],
    page: [80, 85, 90, 101, 106, 111][index] + Math.floor(i / 2),
    block: ["I", "II", "III"][b],
    cycle: i + 1,
    rounds: finalVideo ? 0 : rounds,
    paired,
    circuit,
    rest,
    finalVideo,
    demo: videos[index][i] ?? null,
    amrap: house && b === 2 && [1, 3, 4].includes(i),
    finishSeconds:
      b !== 2
        ? 0
        : house
          ? [600, 300, 360, 300, 300, 420, 2280][i]
          : i === 6
            ? 60
            : i === 2
              ? 10
              : 0,
    cardioSeconds: b === 0 ? [1800] : [1500, 1800],
    cardio:
      !house && i === 3
        ? b === 0
          ? "Elige caminadora, escalera o elíptica durante 30 min continuos."
          : "Elige caminadora o elíptica durante 30 min, o escaleras durante 25–30 min."
        : null,
    finish: b !== 2 ? null : house ? surprise[i] : (gymFinish[i + 1] ?? null),
    exercises: tables[index][i].map(([name, target], j) => ({
      name,
      target,
      seconds: Number(target.match(/^(\d+) segundos\b/)?.[1] ?? 0),
      id: mode + "-" + name,
      videoSearchQuery: "Chuy Almada " + name,
      pair: "ABCD"[Math.floor(j / 2)],
    })),
  };
}
