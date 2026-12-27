import { Alert, Image, View, Text, Pressable } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Picker from "expo-image-picker";
import { repository, type Photo } from "./db/challengeRepo";
import { s, lime, fail, type Props } from "./ui";
const angles = { FRONT: "Frente", SIDE: "Perfil", BACK: "Espalda" };
export function Calendar({ m, update }: Props) {
  async function pick(
    milestone: Photo["milestone"],
    angle: Photo["angle"],
    camera: boolean,
    old?: string,
  ) {
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
        return Alert.alert("Permite el acceso a la cámara.");
      const result = await (
        camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
      )({ mediaTypes: ["images"], quality: 0.8 });
      if (result.canceled) return;
      const source = new File(result.assets[0].uri);
      const target = new File(
        Paths.document,
        (m.testing ? "toro-test-" : "toro-") + Date.now() + source.extension,
      );
      source.copy(target);
      update(() => {
        try {
          repository(m.testing).photo({
            milestone,
            angle,
            local_uri: target.uri,
          });
        } catch (e) {
          target.delete();
          throw e;
        }
        if (old && new File(old).exists) new File(old).delete();
      });
    } catch (e) {
      fail(e);
    }
  }
  return (
    <>
      <Text style={s.title}>{m.history.length} de 45 días</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {Array.from({ length: 45 }, (_, i) => {
          const d = i + 1,
            log = m.history.find((h) => h.day_number === d);
          return (
            <Pressable
              key={d}
              onPress={() =>
                log &&
                Alert.alert(
                  "Día " + d,
                  log.date_completed +
                    (log.laps == null
                      ? ""
                      : "\nAMRAP · " + log.laps + " vueltas"),
                )
              }
              style={{ width: "20%", padding: 3 }}
            >
              <Text
                style={{
                  textAlign: "center",
                  paddingVertical: 11,
                  borderRadius: 10,
                  fontWeight: "bold",
                  backgroundColor: log ? lime : "#242B27",
                  color: log ? "black" : d === m.day ? lime : "white",
                }}
              >
                {d}
                {log ? " ×" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.title}>Antes y después</Text>
      <Text style={s.muted}>
        Guarda las tres fotos sin editar. El día 45 repite los ángulos, la luz
        y, si puedes, la ropa del día 1. Toca una imagen para reemplazarla
        durante ese día.
      </Text>
      {(Object.keys(angles) as Photo["angle"][]).map((angle) => (
        <View key={angle} style={s.card}>
          <Text style={s.tag}>{angles[angle]}</Text>
          <View style={s.row}>
            {(["DAY_1", "DAY_45"] as const).map((milestone) => {
              const d = milestone === "DAY_1" ? 1 : 45;
              const uri = m.photos.find(
                (p) => p.angle === angle && p.milestone === milestone,
              )?.local_uri;
              return (
                <Pressable
                  key={d}
                  style={{ flex: 1, gap: 6 }}
                  disabled={d !== m.day}
                  onPress={() =>
                    Alert.alert(angles[angle], "Día " + d, [
                      {
                        text: "Cámara",
                        onPress: () => pick(milestone, angle, true, uri),
                      },
                      {
                        text: "Galería",
                        onPress: () => pick(milestone, angle, false, uri),
                      },
                      { text: "Cancelar" },
                    ])
                  }
                >
                  <Text style={s.body}>
                    {uri ? "✓" : "○"} Día {d}
                  </Text>
                  {uri ? (
                    <Image
                      resizeMode="contain"
                      source={{ uri }}
                      style={{ width: "100%", height: 205 }}
                    />
                  ) : (
                    <Text
                      style={[
                        s.input,
                        {
                          height: 205,
                          textAlign: "center",
                          textAlignVertical: "center",
                        },
                      ]}
                    >
                      {d === m.day ? "+ Foto" : "Sin foto"}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </>
  );
}
