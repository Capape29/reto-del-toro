import * as N from "expo-notifications";
import type { Reminders } from "../db/challengeRepo";
const channelId = "toro";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export const times = {
  workout_time: "Ejercicio · primero calienta",
  reading_time: "Lee al menos 10 páginas",
  morning_goals_time: "Tu dirección · metas de la mañana",
  night_goals_time: "Tu dirección · reflexión nocturna",
};
export const cancel = N.cancelAllScheduledNotificationsAsync;
export async function schedule(r: Reminders, completed: string | null) {
  if (!r.enabled) return cancel();
  await N.setNotificationChannelAsync(channelId, {
    name: "Toro 45",
    importance: N.AndroidImportance.DEFAULT,
  });
  if (!(await N.requestPermissionsAsync()).granted)
    throw Error("Activa las notificaciones en Android.");
  await cancel();
  if (completed) {
    const date = new Date(completed);
    date.setDate(date.getDate() + 1);
    date.setHours(9, 0, 0, 0);
    if (+date > Date.now())
      await N.scheduleNotificationAsync({
        content: {
          title: "Día 46",
          body: "Misión cumplida. Mantén la disciplina.",
        },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date, channelId },
      });
    return;
  }
  for (const [key, body] of Object.entries(times)) {
    const [hour, minute] = r[key as keyof typeof times].split(":").map(Number);
    await N.scheduleNotificationAsync({
      content: { title: "Toro 45", body },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId,
      },
    });
  }
}
