/**
 * Declared prop types of a page, in depth (lote R of spec 0035).
 *
 * `compare` crosses the shape the mockup data produced with the types the
 * page declares, so a field typed `string | null` accepts both even when the
 * example data only showed one of them. This module reads the TypeScript
 * declarations of the page file and of the project files it imports
 * (`@/…` resolves to `resources/js/…`, relative imports from the importing
 * file) and flattens the `…Props` type into the same flat shape the
 * comparison uses (`history[].notes` → `["null", "string"]`).
 *
 * It is a small reader for the declaration forms the mockups use, not a
 * TypeScript compiler: interfaces (with `extends`), type aliases, unions,
 * intersections, inline object types, `T[]`, `Array<T>`, `Partial<T>`,
 * `Record<K, V>`, literals and the primitive types. A name it cannot
 * resolve counts as `object` without children; `any` and `unknown` accept
 * every JSON type; `Record<…>` and index signatures mark the path as open
 * (`<path>.*`), so unknown keys below it are not reported as extra.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** JSON types a prop can have (same as `ShapeType` of `backend.ts`). */
type JsonType = "string" | "number" | "boolean" | "null" | "array" | "object";
/** Flat shape: prop path → sorted JSON types. */
type FlatShape = Record<string, JsonType[]>;

const ALL: JsonType[] = ["array", "boolean", "null", "number", "object", "string"];
const MAX_DEPTH = 12;

/** Resolved node of a type. */
interface TypeNode {
  types: Set<JsonType>;
  children: Map<string, { node: TypeNode; optional: boolean }>;
  item: TypeNode | null;
  open: boolean;
}

/** Declarations visible from a file: interfaces and type aliases by name. */
interface Declarations {
  interfaces: Map<string, { extends: string[]; body: string }>;
  aliases: Map<string, string>;
}

function node(types: JsonType[] = []): TypeNode {
  return { types: new Set(types), children: new Map(), item: null, open: false };
}

/** Removes `//` and block comments, keeping string literals intact enough for type reading. */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:"'`])\/\/[^\n]*/gu, "$1");
}

const OPEN = "{<([";
const CLOSE = "}>)]";

/** Splits `text` at `separator` characters outside brackets and quotes. */
function splitTop(text: string, separators: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]!;
    if (quote) {
      current += char;
      if (char === quote && text[index - 1] !== "\\") quote = null;
      continue;
    }
    if (char === "'" || char === "\"" || char === "`") quote = char;
    if (OPEN.includes(char)) depth += 1;
    if (CLOSE.includes(char) && !(char === ">" && text[index - 1] === "=")) depth -= 1;
    if (depth === 0 && separators.includes(char)) {
      parts.push(current);
      current = "";
    } else current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Index just after the bracket that closes the one at `start`. */
function closing(text: string, start: number): number {
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index]!;
    if (OPEN.includes(char)) depth += 1;
    if (CLOSE.includes(char) && !(char === ">" && text[index - 1] === "=")) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return text.length;
}

/** True when the outer brackets `(`…`)` wrap the whole text. */
function wrapped(text: string, open: string): boolean {
  return text.startsWith(open) && closing(text, 0) === text.length;
}

/** Reads the interfaces and type aliases declared in a source. */
export function readDeclarations(source: string, into: Declarations = { interfaces: new Map(), aliases: new Map() }): Declarations {
  const text = stripComments(source);
  for (const match of text.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:declare\s+)?interface\s+([A-Za-z_$][\w$]*)\s*(<[^{]*?>)?\s*(?:extends\s+([^{]+?))?\s*\{/gu)) {
    const open = match.index! + match[0].length - 1;
    const end = closing(text, open);
    const name = match[1]!;
    if (!into.interfaces.has(name)) into.interfaces.set(name, { extends: match[3] ? splitTop(match[3], ",") : [], body: text.slice(open + 1, end - 1) });
  }
  for (const match of text.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:declare\s+)?type\s+([A-Za-z_$][\w$]*)\s*(<[^=]*?>)?\s*=/gu)) {
    let index = match.index! + match[0].length;
    let depth = 0;
    let rhs = "";
    for (; index < text.length; index += 1) {
      const char = text[index]!;
      if (OPEN.includes(char)) depth += 1;
      if (CLOSE.includes(char) && !(char === ">" && text[index - 1] === "=")) depth -= 1;
      if (depth === 0 && char === ";") break;
      if (depth === 0 && char === "\n") {
        const rest = text.slice(index + 1).trimStart();
        const body = rhs.trim();
        if (body && !/[|&=,]$/u.test(body) && !/^[|&]/u.test(rest)) break;
      }
      rhs += char;
    }
    if (!into.aliases.has(match[1]!)) into.aliases.set(match[1]!, rhs.trim());
  }
  return into;
}

/** Project file of an import specifier, or `null` for packages. */
export function resolveImport(root: string, fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) base = join(root, "resources", "js", specifier.slice(2));
  else if (specifier.startsWith("~/")) base = join(root, "resources", "js", specifier.slice(2));
  else if (specifier.startsWith(".")) base = resolve(dirname(fromFile), specifier);
  else return null;
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.d.ts`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(candidate) && !candidate.endsWith("/") && /\.tsx?$/u.test(candidate)) return candidate;
  }
  return null;
}

/**
 * Declarations of a file and of the project files it imports, followed
 * transitively (each file read once). The file's own declarations win.
 */
export function collectDeclarations(root: string, file: string, source?: string): Declarations {
  const declarations: Declarations = { interfaces: new Map(), aliases: new Map() };
  const seen = new Set<string>();
  const queue: Array<{ path: string; text: string | null }> = [{ path: file, text: source ?? null }];
  while (queue.length && seen.size < 40) {
    const { path, text } = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    let content = text;
    if (content === null) {
      try {
        content = readFileSync(path, "utf8");
      } catch {
        continue;
      }
    }
    readDeclarations(content, declarations);
    for (const match of content.matchAll(/import\s+(?:type\s+)?[^'"]*?from\s+['"]([^'"]+)['"]/gu)) {
      const target = resolveImport(root, path, match[1]!);
      if (target && !seen.has(target)) queue.push({ path: target, text: null });
    }
  }
  return declarations;
}

function merge(target: TypeNode, source: TypeNode): TypeNode {
  for (const type of source.types) target.types.add(type);
  target.open ||= source.open;
  if (source.item) target.item = target.item ? merge(target.item, source.item) : source.item;
  for (const [key, child] of source.children) {
    const own = target.children.get(key);
    if (own) {
      merge(own.node, child.node);
      own.optional ||= child.optional;
    } else target.children.set(key, { node: child.node, optional: child.optional });
  }
  return target;
}

/** Members of an object type body. */
function objectNode(body: string, declarations: Declarations, depth: number): TypeNode {
  const out = node(["object"]);
  for (const member of splitTop(body, ";,\n")) {
    if (/^\[[^\]]*\]\s*:/u.test(member)) {
      out.open = true;
      continue;
    }
    const match = /^(?:readonly\s+)?['"]?([A-Za-z_$][\w$-]*)['"]?(\?)?\s*:\s*([\s\S]+)$/u.exec(member);
    if (!match) continue;
    out.children.set(match[1]!, { node: resolveType(match[3]!, declarations, depth + 1), optional: Boolean(match[2]) });
  }
  return out;
}

function namedNode(name: string, args: string[], declarations: Declarations, depth: number): TypeNode {
  if (name === "Array" || name === "ReadonlyArray") {
    const out = node(["array"]);
    out.item = args[0] ? resolveType(args[0], declarations, depth + 1) : node(ALL);
    return out;
  }
  if (name === "Record") {
    const out = node(["object"]);
    out.open = true;
    return out;
  }
  if (name === "Partial" || name === "Readonly" || name === "Required") {
    const inner = args[0] ? resolveType(args[0], declarations, depth + 1) : node(["object"]);
    if (name === "Partial") for (const child of inner.children.values()) child.optional = true;
    if (name === "Required") for (const child of inner.children.values()) child.optional = false;
    return inner;
  }
  if (name === "Date") return node(["string"]);
  const declared = declarations.interfaces.get(name);
  if (declared) {
    const out = objectNode(declared.body, declarations, depth);
    for (const parent of declared.extends) merge(out, resolveType(parent, declarations, depth + 1));
    return out;
  }
  const alias = declarations.aliases.get(name);
  if (alias !== undefined) return resolveType(alias, declarations, depth + 1);
  const unknown = node(["object"]);
  unknown.open = true;
  return unknown;
}

/** Resolves a TypeScript type expression into a node. */
export function resolveType(raw: string, declarations: Declarations, depth = 0): TypeNode {
  const text = raw.trim().replace(/^\|/u, "").replace(/^&/u, "").trim();
  if (depth > MAX_DEPTH || !text) {
    const out = node(ALL);
    out.open = true;
    return out;
  }
  const union = splitTop(text, "|");
  if (union.length > 1) return union.map((part) => resolveType(part, declarations, depth + 1)).reduce((acc, item) => merge(acc, item), node());
  const intersection = splitTop(text, "&");
  if (intersection.length > 1) return intersection.map((part) => resolveType(part, declarations, depth + 1)).reduce((acc, item) => merge(acc, item), node());
  if (wrapped(text, "(")) return resolveType(text.slice(1, -1), declarations, depth + 1);
  if (text.endsWith("[]")) {
    const out = node(["array"]);
    out.item = resolveType(text.slice(0, -2), declarations, depth + 1);
    return out;
  }
  if (wrapped(text, "[")) {
    const out = node(["array"]);
    const items = splitTop(text.slice(1, -1), ",");
    out.item = items.map((part) => resolveType(part.replace(/^[\w$]+\??\s*:/u, ""), declarations, depth + 1)).reduce((acc, item) => merge(acc, item), node());
    return out;
  }
  if (wrapped(text, "{")) return objectNode(text.slice(1, -1), declarations, depth);
  if (/^(string|`[\s\S]*`|'[^']*'|"[^"]*")$/u.test(text)) return node(["string"]);
  if (/^(number|bigint|-?\d+(\.\d+)?)$/u.test(text)) return node(["number"]);
  if (/^(boolean|true|false)$/u.test(text)) return node(["boolean"]);
  if (/^(null|undefined|void)$/u.test(text)) return node(["null"]);
  if (/^(any|unknown)$/u.test(text)) {
    const out = node(ALL);
    out.open = true;
    return out;
  }
  if (/^(object|never)$/u.test(text)) {
    const out = node(["object"]);
    out.open = true;
    return out;
  }
  if (/=>/u.test(text)) return node(["object"]);
  const generic = /^([A-Za-z_$][\w$.]*)\s*(<([\s\S]*)>)?$/u.exec(text);
  if (generic) return namedNode(generic[1]!.split(".").pop()!, generic[3] ? splitTop(generic[3], ",") : [], declarations, depth);
  const out = node(["object"]);
  out.open = true;
  return out;
}

function add(shape: FlatShape, path: string, types: Iterable<JsonType>): void {
  const list = shape[path] ?? (shape[path] = []);
  for (const type of types) if (!list.includes(type)) list.push(type);
  list.sort();
}

/** Flattens a node into `shape`; optional members also allow `null`. */
export function flattenNode(value: TypeNode, shape: FlatShape = {}, prefix = ""): FlatShape {
  if (value.open && prefix) add(shape, `${prefix}.*`, ALL);
  for (const [key, child] of value.children) {
    const path = prefix ? `${prefix}.${key}` : key;
    add(shape, path, child.optional ? [...child.node.types, "null"] : child.node.types);
    flattenNode(child.node, shape, path);
  }
  if (value.item) {
    add(shape, `${prefix}[]`, value.item.types);
    flattenNode(value.item, shape, `${prefix}[]`);
  }
  return shape;
}

/**
 * Declared props of a page source in depth: the first `…Props` interface or
 * type alias of the page, resolved with the declarations of the page and of
 * the project files it imports (`root` and `file` locate them; without
 * them only the page's own declarations are visible).
 */
export function declaredPropsShape(source: string, root?: string, file?: string): FlatShape {
  const declarations = root && file ? collectDeclarations(root, file, source) : readDeclarations(source);
  const text = stripComments(source);
  const name = /(?:^|\n)\s*(?:export\s+)?(?:interface|type)\s+(\w*Props)\b/u.exec(text)?.[1];
  if (!name) return {};
  return flattenNode(namedNode(name, [], declarations, 0));
}
