/**
 * Text imports of the mockup kit (specs 0033 and 0034).
 *
 * The files ending in `.tpl` are TypeScript, TSX, JSON or CSS meant for the
 * consumer project. They are not compiled with the binary: Bun imports them
 * with `with { type: "text" }` and the binary writes them to the project.
 */
declare module "*.tpl" {
  const content: string;
  export default content;
}
