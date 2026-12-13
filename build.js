import { mkdir, copyFile, rm } from "node:fs/promises";

const output = new URL("./dist/", import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const file of ["index.html", "main.js", "spf.js", "robots.txt", "sitemap.xml", "llms.txt", "_headers"]) {
  await copyFile(new URL(`./${file}`, import.meta.url), new URL(file, output));
}
console.log("Built static site in dist/");
