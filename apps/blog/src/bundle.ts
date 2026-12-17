export async function shelfBundle() {
  const result = await Bun.build({
    entrypoints: ["src/shelf/main.ts"],
    target: "browser",
    minify: true,
  });
  if (!result.success)
    throw new AggregateError(result.logs, "Shelf build failed");
  return result.outputs[0];
}
