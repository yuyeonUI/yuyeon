import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import svgLoader from "vite-svg-loader";
import yuyeon from "yuyeon/vite";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: [
      {
        find: "@/",
        replacement: `${resolve("src")}/`,
      },
      {
        find: "%/",
        replacement: `${resolve("../")}/`,
      },
    ],
  },
  plugins: [
    vue(),
    yuyeon(),
    vueJsx(),
    svgLoader({
      svgoConfig: {
        plugins: [
          {
            name: "preset-default",
            params: {
              overrides: {
                removeViewBox: false,
              },
            },
          },
        ],
      },
    }),
  ],
});
