import { registerRootComponent } from "expo";
import { registerWidgetTaskHandler } from "react-native-android-widget";
import App from "./App";
import { widgetTaskHandler } from "./src/storage/widgetSync";
registerWidgetTaskHandler(widgetTaskHandler);
registerRootComponent(App);
