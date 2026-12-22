import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
  srcDir: ".",
  autoIcons: {
    baseIconPath: "assets/icon.svg",
  },
  manifest: {
    name: "EnvSwitch",
    description:
      "Switch instantly between Localhost, Staging, and Production environments while keeping your path, query, and hash.",
    permissions: ["storage", "tabs", "browsingData"],
  },
});
