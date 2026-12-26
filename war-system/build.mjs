import { build } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const { outputFiles } = await build({
  entryPoints: ["src/main.js"],
  loader: { ".glb": "binary", ".mp3": "binary" },
  write: false,
  bundle: true,
  minify: true,
  legalComments: "inline",
  target: "es2021",
});
const css = read("src/style.css").replaceAll(
  /url\(([^)]+woff2)\)/g,
  (_, path) =>
    "url(data:font/woff2;base64," +
    fs.readFileSync("node_modules/@fontsource/" + path).toString("base64") +
    ")",
);
const licenses = [
  "three/LICENSE",
  "@fontsource/barlow/LICENSE",
  "@fontsource/barlow-condensed/LICENSE",
]
  .map((p) => read("node_modules/" + p))
  .join("\n");
const html = read("src/index.html")
  .replace("<!-- styles -->", () => "<style>" + css + "</style>")
  .replace(
    "<!-- app -->",
    () =>
      "<script>" +
      outputFiles[0].text.replaceAll("</script", "<\\/script") +
      "</script><!--\n" +
      licenses +
      "\n-->",
  );
fs.writeFileSync("Ashen-Pass.html", html);
