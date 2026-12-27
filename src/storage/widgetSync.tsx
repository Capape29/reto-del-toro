import storage from "@react-native-async-storage/async-storage";
import {
  requestWidgetUpdate,
  type WidgetTaskHandler,
} from "react-native-android-widget";
import { read, type Model } from "../db/challengeRepo";
import { ToroStreakWidget } from "../widget/ToroStreakWidget";
const key = "ToroStreakWidget";
async function save(m: Model | null) {
  const data = m?.widget ?? null;
  await storage.setItem(key, JSON.stringify(data));
  return <ToroStreakWidget data={data} completed={!!m?.state.completed_at} />;
}
export async function sync(m: Model | null) {
  const widget = await save(m);
  await requestWidgetUpdate({ widgetName: key, renderWidget: () => widget });
}
export const widgetTaskHandler: WidgetTaskHandler = async ({
  widgetAction,
  renderWidget,
}) => {
  if (widgetAction === "WIDGET_DELETED") return;
  try {
    renderWidget(await save(read()));
  } catch {
    renderWidget(
      <ToroStreakWidget
        data={JSON.parse((await storage.getItem(key)) ?? "null")}
      />,
    );
  }
};
