export const scripts = {
  "/shelf.js": "src/shelf/main.ts",
  "/chat.js": "src/chat/index.ts",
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
