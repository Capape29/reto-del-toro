import {
  FlexWidget,
  ImageWidget,
  TextWidget,
} from "react-native-android-widget";
import type { Model } from "../db/challengeRepo";
export function ToroStreakWidget({
  data: d,
  completed = false,
}: {
  data: Model["widget"] | null;
  completed?: boolean;
}) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        width: "match_parent",
        height: "match_parent",
        backgroundColor: "#151918",
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
      }}
    >
      <ImageWidget
        image={require("../../assets/toro45.png")}
        imageWidth={32}
        imageHeight={32}
        radius={8}
      />
      <TextWidget
        text={"TORO 45   /   RACHA " + (d?.streak_count ?? 0)}
        style={{ fontSize: 13, color: "#D3FA62" }}
      />
      <TextWidget
        text={"Día " + (d?.current_day ?? 1) + " de 45"}
        style={{ color: "#FFFFFF", fontSize: 23, fontWeight: "bold" }}
      />
      <TextWidget
        text={
          !d
            ? "Empezar"
            : completed
              ? "Misión cumplida"
              : d.day_stamped_today
                ? "✓ Tachado"
                : d.pending_checks_count
                  ? d.pending_checks_count + " pendientes"
                  : "Listo para tachar"
        }
        style={{ color: "#D3FA62", fontSize: 14 }}
      />
    </FlexWidget>
  );
}
