export const base = {
  zero_alcohol: "Cero alcohol",
  daily_workout: "Ejercicio diario",
  no_junk_food:
    "Cero comida chatarra · incluye refrescos, frituras, comida rápida, pan dulce y chocolates",
  daily_reading: "Lectura · mínimo 10 páginas",
};
export const weekly = [
  "Agua helada en cada baño · incomodidad voluntaria",
  "Meditación guiada · 5–10 min por la mañana o por la noche",
  "Autocontrol · observa tus impulsos y usa temporizadores para el celular",
  "Escribe y reflexiona a mano 5–10 min. Tu dirección · anota metas a corto, medio y largo plazo. Léelas al despertar y antes de dormir. ¿Qué hiciste hoy para acercarte a ellas?",
  "Orden y servicio · tiende la cama y depura o dona en silencio",
  "Finanzas · registra cada gasto. Antes de comprar pregúntate si te acerca a tus metas o solo te da placer momentáneo.",
];
export const warmup = "Chuy Almada calentamiento";
export const modes = { HOME: "Casa", GYM: "Gimnasio" };
export const levels = {
  BEGINNER: "Principiante",
  INTERMEDIATE: "Intermedio",
  ADVANCED: "Avanzado",
};
export type Mode = keyof typeof modes;
export type Level = keyof typeof levels;
