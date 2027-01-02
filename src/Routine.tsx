import { useState, useEffect } from "react";
import { Text, View, Alert, Linking } from "react-native";
import { routine } from "./data/routines";
import { warmup, modes } from "./data/rules";
import { repository } from "./db/challengeRepo";
import { s, lime, Button, video, fail, type Props } from "./ui";
function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function Timer({
  seconds,
  title,
  rest = false,
}: {
  seconds: number[];
  title: string;
  rest?: boolean;
}) {
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(0);
  function start(duration: number) {
    setLeft(duration);
    setEnd(Date.now() + duration * 1000);
  }
  useEffect(() => {
    if (!end) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) {
        clearInterval(interval);
        setEnd(0);
        Alert.alert("Tiempo cumplido", title);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [end]);
  if (left)
    return (
      <View
        style={[
          s.card,
          { backgroundColor: lime, alignItems: "center" },
          rest && { flexDirection: "row", padding: 10, gap: 6 },
        ]}
      >
        {!rest && <Text style={[s.tag, { color: "#202817" }]}>{title}</Text>}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            fontVariant: ["tabular-nums"],
            fontWeight: "900",
            fontSize: rest ? 44 : 60,
            flex: rest ? 1 : undefined,
            color: "#111711",
          }}
        >
          {clock(left)}
        </Text>
        <View style={s.row}>
          <Button
            label={end ? "Pausar" : "Reanudar"}
            on={() => (end ? setEnd(0) : start(left))}
          />
          <Button
            label="Cancelar"
            on={() => {
              setEnd(0);
              setLeft(0);
            }}
          />
        </View>
      </View>
    );
  return (
    <View
      style={
        rest
          ? [
              s.card,
              s.row,
              {
                flexWrap: "wrap",
                justifyContent: "space-between",
                padding: 10,
              },
            ]
          : { gap: 6 }
      }
    >
      {rest && <Text style={s.tag}>DESCANSO</Text>}
      <View style={[s.row, { flexWrap: "wrap" }]}>
        {seconds.map((duration) => (
          <Button
            key={duration}
            active={!rest}
            label={
              rest
                ? duration + " s"
                : "▶ " +
                  (seconds.length === 1 ? "Iniciar " : "") +
                  clock(duration)
            }
            on={() => start(duration)}
          />
        ))}
      </View>
    </View>
  );
}
export function RestBar({ m }: Pick<Props, "m">) {
  const { rest } = routine(m.day, m.state.mode, m.state.level);
  return (
    <View style={{ paddingHorizontal: 17, paddingBottom: 10 }}>
      <Timer rest title="Descanso" seconds={rest} />
    </View>
  );
}
function Laps({ m, update }: Props) {
  const change = (delta: 1 | -1) =>
    update(() => repository(m.testing).changeLaps(m.day, delta));
  return (
    <>
      <Text style={s.muted}>
        Completa tantas vueltas como puedas en 5 minutos. Cada cambio se guarda
        automáticamente.
      </Text>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Button
          label="− 1"
          disabled={m.locked || !m.laps}
          on={() => change(-1)}
        />
        <Text style={s.title}>
          {m.laps} {m.laps === 1 ? "vuelta" : "vueltas"}
        </Text>
        <Button active label="+ 1" disabled={m.locked} on={() => change(1)} />
      </View>
    </>
  );
}
export function Routine(p: Props) {
  const { day, state } = p.m;
  const r = routine(day, state.mode, state.level);
  return (
    <>
      <Text style={s.tag}>
        {modes[state.mode]} / BLOQUE {r.block} / CICLO {r.cycle} DE 7 · PÁG.{" "}
        {r.page}
      </Text>
      <Text style={s.title}>{r.title}</Text>
      <Button
        active
        label={"Calentamiento obligatorio · " + warmup}
        on={() => video(warmup)}
      />
      {r.cardio && (
        <View style={s.card}>
          <Text style={s.tag}>PRIMERO · CARDIO</Text>
          <Text style={s.body}>{r.cardio}</Text>
          <Timer title="Cardio" seconds={r.cardioSeconds} />
          <Text style={s.tag}>DESPUÉS · ABDOMEN</Text>
        </View>
      )}
      {r.demo && (
        <Button
          label="▶ Video del manual · rutina completa ↗"
          on={() => Linking.openURL(r.demo).catch(fail)}
        />
      )}
      {!r.finalVideo && (
        <>
          <Text style={s.body}>
            {r.rounds}{" "}
            {r.circuit
              ? "rondas"
              : r.paired
                ? "series por biserie · haz ambos ejercicios seguidos"
                : "series por ejercicio"}
          </Text>
          <Text style={s.muted}>
            {r.circuit
              ? "Descansa 20 s entre ejercicios y 90 s entre rondas."
              : "Descansa " +
                r.rest.filter((n) => n !== 10).join("–") +
                " s entre " +
                (r.paired ? "biseries." : "series.")}
          </Text>
          {!r.circuit && (
            <Text style={s.muted}>
              Carga · sube un poco si completas todas las repeticiones con buena
              técnica y te quedan 2–3 en reserva. Baja si pierdes postura,
              acortas el recorrido o no llegas al objetivo.
            </Text>
          )}
        </>
      )}
      {r.exercises.map((e, i) => (
        <View style={s.card} key={e.id}>
          <Text style={s.tag}>
            {r.paired ? "BISERIE " + e.pair : "EJERCICIO " + (i + 1)}
          </Text>
          <Text style={s.body}>{e.name}</Text>
          <Text style={s.tag}>
            {/^\d+$/.test(e.target) ? e.target + " repeticiones" : e.target}
          </Text>
          {e.seconds > 0 && <Timer title={e.name} seconds={[e.seconds]} />}
          <View style={[s.row, { flexWrap: "wrap" }]}>
            <Button
              label="▶ Video del día"
              on={() => Linking.openURL(r.demo).catch(fail)}
            />
          </View>
        </View>
      ))}
      {r.finish && (
        <View style={s.card}>
          <Text style={s.tag}>
            {r.finalVideo
              ? "PRUEBA FINAL"
              : state.mode === "GYM"
                ? "FINALIZADOR"
                : "TORO SORPRESA · TRAS LAS RONDAS"}
          </Text>
          <Text style={s.body}>{r.finish}</Text>
          {r.finalVideo && (
            <Button
              active
              label="Buscar Ruge la bestia en YouTube ↗"
              on={() => video("Chuy Almada Ruge la bestia")}
            />
          )}
          {r.finishSeconds > 0 && (
            <Timer
              title={
                r.amrap
                  ? "AMRAP"
                  : r.circuit
                    ? "Toro sorpresa"
                    : r.cycle === 7
                      ? "Wall sit"
                      : "Descanso"
              }
              seconds={[r.finishSeconds]}
            />
          )}
          {r.amrap && <Laps {...p} />}
          {state.mode === "HOME" && [5, 6].includes(r.cycle) && (
            <>
              <Text style={s.tag}>
                {r.cycle === 5 ? "PLANCHA POR VUELTA" : "WALL SIT"}
              </Text>
              <Timer
                title={r.cycle === 5 ? "Plancha" : "Wall sit"}
                seconds={[r.cycle === 5 ? 30 : 60]}
              />
            </>
          )}
        </View>
      )}
    </>
  );
}
