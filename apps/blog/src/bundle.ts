export const scripts = {
  "/shelf.js": "src/shelf/main.ts",
  "/terminal.js": "src/terminal/index.ts",
  "/trio.js": "src/trio/index.ts",
  "/chess.js": "src/chess/index.ts",
};
export async function shelfBundle(source: string) {
  const result = await Bun.build({
    entrypoints: [source],
    target: "browser",
    minify: true,
  });
  if (!result.success)
    throw new AggregateError(result.logs, "Shelf build failed");
  return result.outputs[0];
}
