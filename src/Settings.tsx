import { useState } from "react";
import { Text, TextInput, View, Alert, Switch } from "react-native";
import { File } from "expo-file-system";
import { modes, levels, type Mode, type Level } from "./data/rules";
import { repository, type Model } from "./db/challengeRepo";
import { schedule, times, cancel } from "./notifications/schedulers";
import { Button, s, fail, lime, type Props } from "./ui";
export function Setup({
  m,
  update,
}: {
  m: Model | null;
  update: Props["update"];
}) {
  const [mode, setMode] = useState<Mode>(m?.state.mode ?? "HOME");
  const [level, setLevel] = useState<Level>(m?.state.level ?? "BEGINNER");
  return (
    <View style={s.card}>
      <Text style={s.tag}>MODALIDAD</Text>
      <View style={s.row}>
        {(Object.keys(modes) as Mode[]).map((k) => (
          <Button
            key={k}
            label={modes[k]}
            active={mode === k}
            on={() => setMode(k)}
          />
        ))}
      </View>
      <Text style={s.tag}>NIVEL</Text>
      {(Object.keys(levels) as Level[]).map((k) => (
        <Button
          key={k}
          label={levels[k]}
          active={level === k}
          on={() => setLevel(k)}
        />
      ))}
      <Button
        active
        label={m ? "Guardar entrenamiento" : "Comenzar el día 1"}
        on={() =>
          update(() => repository(m?.testing ?? false).configure(mode, level))
        }
      />
    </View>
  );
}
export function Settings({
  m,
  update,
  switchMode,
}: Props & { switchMode: () => void }) {
  const [r, set] = useState(m.reminders);
  async function save() {
    if (
      (Object.keys(times) as (keyof typeof times)[]).some(
        (k) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(r[k]),
      )
    )
      return Alert.alert("Usa el formato HH:mm");
    try {
      if (m.testing) return;
      await schedule(r, m.state.completed_at);
      repository(false).preferences(r);
      update(() => {});
      Alert.alert("Recordatorios guardados");
    } catch (e) {
      fail(e);
    }
  }
  function clear() {
    Alert.alert(
      m.testing ? "¿Reiniciar las pruebas?" : "¿Borrar el reto completo?",
      m.testing
        ? "Solo se borrarán los registros y fotos de prueba. Volverás al día 1 de la simulación."
        : "Se eliminarán los registros, las fotos de la app y los recordatorios. Esta acción es irreversible.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: m.testing ? "Reiniciar pruebas" : "Borrar todo",
          style: "destructive",
          onPress: async () => {
            try {
              if (!m.testing) await cancel();
              update(() => {
                for (const p of m.photos) {
                  const file = new File(p.local_uri);
                  if (file.exists) file.delete();
                }
                const repo = repository(m.testing);
                repo.reset();
                if (m.testing) repo.configure(m.state.mode, m.state.level);
              });
            } catch (e) {
              fail(e);
            }
          },
        },
      ],
    );
  }
  return (
    <>
      <Text style={s.title}>Ajustes</Text>
      <View style={s.card}>
        <Text style={s.tag}>MODO DE PRUEBAS</Text>
        <Text style={s.muted}>
          El calendario de pruebas se guarda por separado. Tacha un día en Hoy y
          pulsa «Simular día siguiente». El widget y los avisos siguen
          vinculados al reto real.
        </Text>
        <Button
          label={m.testing ? "Volver al reto real" : "Abrir modo de pruebas"}
          active
          on={switchMode}
        />
      </View>
      <Setup m={m} update={update} />
      {!m.testing && (
        <>
          <View style={s.card}>
            <View style={s.row}>
              <Text style={[s.body, { flex: 1 }]}>Recordatorios locales</Text>
              <Switch
                value={!!r.enabled}
                thumbColor={lime}
                onValueChange={(v) => set({ ...r, enabled: Number(v) })}
              />
            </View>
            {(Object.keys(times) as (keyof typeof times)[]).map((k) => (
              <View key={k} style={s.row}>
                <Text style={[s.muted, { flex: 1 }]}>{times[k]}</Text>
                <TextInput
                  style={s.input}
                  value={r[k]}
                  maxLength={5}
                  onChangeText={(v) => set({ ...r, [k]: v })}
                />
              </View>
            ))}
            <Text style={s.muted}>
              Al terminar, solo recibirás el aviso del día 46 a las 09:00.
            </Text>
            <Button active label="Guardar recordatorios" on={save} />
          </View>
        </>
      )}
      <View style={s.card}>
        <Text style={s.tag}>SUPLEMENTACIÓN · NO OBLIGATORIA</Text>
        <Text style={s.body}>
          El manual los presenta en este orden de prioridad (pág. 73).
          {"\n"}1. Creatina{"\n"}2. Proteína{"\n"}3. Glutamina{"\n"}4.
          Pre-entreno
          {"\n"}Ninguno es requisito para tachar el día.
        </Text>
      </View>
      <Button
        label={m.testing ? "Reiniciar pruebas" : "Reiniciar el reto"}
        on={clear}
      />
    </>
  );
}
