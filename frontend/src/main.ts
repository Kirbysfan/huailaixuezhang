import { createSSRApp } from "vue";
import App from "./App.vue";
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import uviewPlus from 'uview-plus'
export function createApp() {
  const app = createSSRApp(App);
  app.use(uviewPlus)
  app.use(ElementPlus);

  return {
    app,
  };
}
