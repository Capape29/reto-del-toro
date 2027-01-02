import { useEffect, useState, useRef } from "react";
import {
  StatusBar,
  Image,
  ScrollView,
  Text,
  View,
  Alert,
  Pressable,
  AppState,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { checks, localDate } from "./src/domain/challengeEngine";
import { repository } from "./src/db/challengeRepo";
import { warmup, type Mode, type Level } from "./src/data/rules";
import { sync } from "./src/storage/widgetSync";
import { schedule } from "./src/notifications/schedulers";
import { Button, s, lime, fail, video, type Props } from "./src/ui";
import { Setup, Settings, BackupPanel } from "./src/Settings";
import { Calendar } from "./src/Calendar";
import { Routine, RestBar } from "./src/Routine";
const tabs = ["Hoy", "Rutina", "Calendario", "Ajustes"];
const logo = require("./assets/toro45.png");
function Today({ m, update, go }: Props & { go: (i: number) => void }) {
  const { widget: w, day, locked, marks } = m;
  const list = checks(day);
  const { stamp, toggle, advance } = repository(m.testing);
  if (m.state.completed_at) {
    const tomorrow = new Date(m.state.completed_at);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return (
      <>
        <View style={[s.card, { paddingVertical: 32 }]}>
          <Text style={s.tag}>TORO 45 / 45 DE 45</Text>
          <Text style={[s.title, { fontSize: 40 }]}>Misión cumplida</Text>
          <Text style={s.body}>
            Completaste los 45 días. Día 46 · Mantén la disciplina.
          </Text>
          <Button active label="Comparar mis fotos" on={() => go(2)} />
          {!m.testing &&
            +tomorrow > Date.now() &&
            (m.reminders.enabled ? (
              <Text style={s.muted}>
                Recordatorio del día 46 activado para las 09:00.
              </Text>
            ) : (
              <Button
                label="Activar aviso del día 46 en Ajustes"
                on={() => go(3)}
              />
            ))}
        </View>
      </>
    );
  }
  function close() {
    update(() => stamp(day));
  }
  function confirm() {
    if (
      (day === 1 || day === 45) &&
      m.photos.filter((p) => p.milestone === "DAY_" + day).length < 3
    )
      return Alert.alert(
        "Faltan fotos",
        "Puedes completar la evidencia en Calendario antes de pasar al siguiente día.",
        [
          { text: "Ver fotos", onPress: () => go(2) },
          { text: "Tachar igualmente", onPress: close },
        ],
      );
    close();
  }
  function mark(id: string) {
    const change = () => update(() => toggle(day, id));
    if (id === "daily_workout" && !marks[id])
      Alert.alert("Calentamiento obligatorio", warmup, [
        { text: "Cancelar" },
        { text: "Ver calentamiento", onPress: () => video(warmup) },
        { text: "Ya calenté y entrené", onPress: change },
      ]);
    else change();
  }
  return (
    <>
      <View style={[s.card, { backgroundColor: lime }]}>
        <Text style={[s.tag, { color: "#33401B" }]}>
          SEMANA 0{w.week_number} / RACHA {w.streak_count}
        </Text>
        <Text style={{ fontSize: 40, fontWeight: "900", color: "#141815" }}>
          {"Día " + day + " / 45"}
        </Text>
        <View
          style={{ height: 6, borderRadius: 5, backgroundColor: "#B1D54D" }}
        >
          <View
            style={{
              height: 6,
              borderRadius: 5,
              backgroundColor: "#161B12",
              width: `${((list.length - w.pending_checks_count) / list.length) * 100}%`,
            }}
          />
        </View>
        <Text style={{ color: "#202817", fontWeight: "700" }}>
          {locked
            ? m.row.is_stamped && w.day_stamped_today
              ? m.testing
                ? "Día tachado · puedes simular mañana"
                : "Día tachado · continúa mañana"
              : "Avance en pausa · revisa la fecha del teléfono"
            : list.length -
              w.pending_checks_count +
              " de " +
              list.length +
              " requisitos"}
        </Text>
      </View>
      {m.testing && locked && (
        <Button
          active
          label="Simular día siguiente →"
          on={() => update(advance)}
        />
      )}
      {!m.testing && locked && (
        <View style={s.card}>
          <Text style={s.body}>
            Fecha del teléfono · {m.today}
            {"\n"}Último tachado · {w.last_completed_date}
          </Text>
          <Text style={s.muted}>
            {m.row.is_stamped
              ? "El siguiente día se abre"
              : "Este día sigue pendiente. Se habilita"}{" "}
            cuando la fecha del teléfono es posterior al último tachado.
          </Text>
          <Button
            label="Volver a comprobar la fecha"
            on={() => update(() => {})}
          />
        </View>
      )}
      {(day === 1 || day === 45) && (
        <Button
          label={
            "Fotos del día " +
            day +
            "   ·   " +
            m.photos.filter((p) => p.milestone === "DAY_" + day).length +
            " / 3"
          }
          on={() => go(2)}
        />
      )}
      {["REGLAS BASE", "TAREAS ACUMULADAS"].map((label, i) => (
        <View key={label} style={s.card}>
          <Text style={s.tag}>{label}</Text>
          {(i ? list.slice(4) : list.slice(0, 4)).map(([id, name]) => (
            <Pressable
              key={id}
              style={[s.row, { minHeight: 45 }]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!marks[id], disabled: locked }}
              disabled={locked}
              onPress={() => mark(id)}
            >
              <Text
                style={{ fontSize: 23, color: marks[id] ? lime : "#86948D" }}
              >
                {marks[id] ? "☑" : "☐"}
              </Text>
              <Text
                style={[
                  s.body,
                  { flex: 1, color: marks[id] ? lime : "#F1F5EE" },
                ]}
              >
                {i ? "S" + id + " · " : ""}
                {name}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
      <Button
        active
        disabled={locked || !!w.pending_checks_count}
        label={
          locked
            ? m.row.is_stamped
              ? "Día cerrado"
              : "En espera de fecha"
            : "Tachar Día " + day
        }
        on={confirm}
      />
    </>
  );
}
export default function App() {
  const [testing, setTesting] = useState(false);
  return (
    <Session
      key={String(testing)}
      testing={testing}
      switchMode={(mode, level) => {
        try {
          const target = repository(!testing);
          if (!testing && !target.read()) target.configure(mode, level);
          setTesting(!testing);
        } catch (e) {
          fail(e);
        }
      }}
    />
  );
}
function Session({
  testing,
  switchMode,
}: {
  testing: boolean;
  switchMode: (mode: Mode, level: Level) => void;
}) {
  const { read } = repository(testing);
  const [m, set] = useState(read);
  const [tab, go] = useState(0);
  const today = m?.today;
  const completed = m?.state.completed_at;
  const restored = useRef(false);
  function onRestored() {
    const model = read()!;
    restored.current = completed !== model.state.completed_at;
    set(model);
    go(0);
    schedule(model.reminders, model.state.completed_at)
      .then(() =>
        Alert.alert("Copia restaurada", "Tu progreso está disponible en Hoy."),
      )
      .catch(() =>
        Alert.alert(
          "Progreso restaurado",
          "Revisa los permisos y vuelve a guardar los recordatorios en Ajustes.",
        ),
      );
  }
  useEffect(() => {
    if (testing) return;
    function refresh() {
      set(read());
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const focus = AppState.addEventListener("focus", () => {
      if (today && today !== localDate()) refresh();
    });
    const timer = setInterval(() => {
      if (today && today !== localDate()) refresh();
    }, 10000);
    return () => {
      subscription.remove();
      focus.remove();
      clearInterval(timer);
    };
  }, [today, testing, read]);
  useEffect(() => {
    if (!testing) sync(m).catch(console.warn);
  }, [m, testing]);
  useEffect(() => {
    if (restored.current) {
      restored.current = false;
      return;
    }
    if (!testing && completed && m?.reminders.enabled)
      schedule(m.reminders, completed).catch(fail);
  }, [completed]);
  function update(fn: () => void) {
    try {
      fn();
      const model = read();
      set(model);
      if (!model) go(0);
    } catch (e) {
      fail(e);
      set(read());
    }
  }
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#101312" }}>
        <StatusBar barStyle="light-content" />
        <View style={[s.row, { padding: 19, justifyContent: "space-between" }]}>
          <View style={s.row}>
            {m && (
              <Image
                source={logo}
                resizeMethod="resize"
                style={{ width: 40, height: 40, borderRadius: 12 }}
              />
            )}
            <Text style={[s.title, { fontSize: 21, fontStyle: "italic" }]}>
              TORO <Text style={{ color: lime }}>45</Text>
            </Text>
          </View>
          <Text style={s.tag}>{m ? "DÍA " + m.day : "MANUAL 2.0"}</Text>
        </View>
        {testing && (
          <View
            style={[
              s.row,
              {
                paddingHorizontal: 16,
                paddingBottom: 10,
                justifyContent: "space-between",
              },
            ]}
          >
            <Text style={s.tag}>PRUEBAS · {m?.today}</Text>
            <Button label="Salir" on={() => switchMode("HOME", "BEGINNER")} />
          </View>
        )}
        {tab === 1 && m && <RestBar key={m.day} m={m} />}
        <ScrollView
          key={tab + "-" + m?.day + "-" + (testing && m?.locked)}
          contentContainerStyle={{
            paddingHorizontal: 17,
            paddingBottom: 35,
            gap: 15,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {!m ? (
            <>
              <Image
                source={logo}
                accessibilityLabel="Toro 45"
                resizeMethod="resize"
                style={{
                  width: 178,
                  height: 178,
                  borderRadius: 28,
                  alignSelf: "center",
                }}
              />
              <Text style={[s.title, { fontSize: 42 }]}>
                45 días de disciplina
              </Text>
              <Text style={s.body}>
                Cuatro reglas diarias y una tarea nueva cada semana. Si faltas,
                retoma el día que dejaste.
              </Text>
              <Setup m={null} update={update} />
              {!testing && (
                <BackupPanel existing={false} onRestored={onRestored} />
              )}
            </>
          ) : tab === 0 ? (
            <Today m={m} update={update} go={go} />
          ) : tab === 1 ? (
            <Routine m={m} update={update} />
          ) : tab === 2 ? (
            <Calendar m={m} update={update} />
          ) : (
            <Settings
              onRestored={onRestored}
              m={m}
              update={update}
              switchMode={() => switchMode(m.state.mode, m.state.level)}
            />
          )}
        </ScrollView>
        {m && (
          <View
            style={[
              s.row,
              { backgroundColor: "#1C211F", justifyContent: "space-evenly" },
            ]}
          >
            {tabs.map((name, i) => (
              <Pressable
                key={name}
                onPress={() => go(i)}
                style={{ paddingVertical: 19 }}
              >
                <Text
                  style={{
                    fontWeight: "800",
                    color: i === tab ? lime : "#ACB7AE",
                  }}
                >
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
