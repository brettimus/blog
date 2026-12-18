// Bundle a local-only export hook so the live page never loads GLTFExporter.
import { chromium } from "@playwright/test";
const destination = process.argv[2];
if (!destination) throw new Error("Provide an output GLB path");
const result = await Bun.build({
  entrypoints: ["src/shelf/main.ts"],
  target: "browser",
  plugins: [
    {
      name: "export-shelf",
      setup(build) {
        build.onLoad({ filter: /shelf\/main\.ts$/ }, async ({ path }) => {
          const source = await Bun.file(path).text();
          const insertion = "const illuminate = await lighting(scene, wallAO);";
          if (!source.includes(insertion))
            throw new Error("Missing shelf export point");
          return {
            loader: "ts",
            contents:
              'import {GLTFExporter} from "three/addons/exporters/GLTFExporter.js";\n' +
              source.replace(
                insertion,
                `
 scene.traverse(o=>{
   if(o.material?.transparent)o.visible=false;
   if(o.material) {
     o.material.roughnessMap=null;
     o.material.aoMap=null;
   }
 });
 const data=await new GLTFExporter().parseAsync(scene,{binary:true,maxTextureSize:1024});
 await fetch('/save-glb',{method:'POST',body:data});
 return;
 ${insertion}`,
              ),
          };
        });
      },
    },
  ],
});
if (!result.success) throw new AggregateError(result.logs);
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const script = await result.outputs[0].text();
  await page.route("**/shelf.js", (route) =>
    route.fulfill({ body: script, contentType: "text/javascript" }),
  );
  await page.route("**/save-glb", async (route) => {
    const buffer = route.request().postDataBuffer();
    if (!buffer || buffer.toString("ascii", 0, 4) !== "glTF")
      throw new Error("Invalid GLB");
    await Bun.write(destination, buffer);
    await route.fulfill({ body: "ok" });
  });
  await Promise.all([
    page.waitForResponse("**/save-glb", { timeout: 90000 }),
    page.goto("http://127.0.0.1:" + (process.env.PORT || "8007") + "/"),
  ]);
} finally {
  await browser.close();
}
