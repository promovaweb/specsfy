/** Resolves the Designfy release required by the Specsfy framework. */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { error as appError } from "../app/errors.ts";
import { paths } from "../config/paths.ts";
import { apiHeaders } from "./github.ts";
import { assetName, parseChecksums, type FetchLike } from "./updater.ts";

const execFileAsync = promisify(execFile);
export const DESIGNFY_REPOSITORY = "https://github.com/promovaweb/designfy.git";
export const DESIGNFY_TAG = "v0.1.4";
export const DESIGNFY_SKILLS = [
  "designfy",
  "designfy-accessibility",
  "designfy-components",
  "designfy-content",
  "designfy-design-system",
  "designfy-motion",
  "designfy-responsive",
  "designfy-review",
  "designfy-systems",
  "designfy-viewspec",
  "designfy-websites",
] as const;

const releases = "https://api.github.com/repos/promovaweb/designfy/releases";
const executableName = process.platform === "win32" ? "designfy.exe" : "designfy";

/** A compatible binary can be shared by all projects without touching PATH. */
export function designfyBinaryPath(): string {
  return join(paths.base(), "bin", DESIGNFY_TAG, executableName);
}

async function compatible(path: string): Promise<boolean> {
  try {
    const result = await execFileAsync(path, ["--version"], { encoding: "utf8", timeout: 5_000 });
    return result.stdout.trim() === `designfy ${DESIGNFY_TAG.slice(1)}`;
  } catch {
    return false;
  }
}

/** Checks the managed binary and an independently installed compatible one. */
export async function hasDesignfyBinary(): Promise<boolean> {
  if (await compatible(designfyBinaryPath())) return true;
  const onPath = Bun.which(executableName);
  return Boolean(onPath && await compatible(onPath));
}

/** Downloads the selected asset through the private GitHub Releases API. */
export async function fetchDesignfyBinary(asset: string, fetcher: FetchLike = fetch): Promise<ArrayBuffer> {
  const headers = await apiHeaders("specsfy-designfy");
  const accessHint = "Authenticate to GitHub with access to promovaweb/designfy (specsfy github.token or gh auth login).";
  const request = async (url: string, accept: string): Promise<Response> => {
    let response: Response;
    try {
      response = await fetcher(url, {
        headers: { ...headers, Accept: accept },
        signal: AbortSignal.timeout(120_000),
      });
    } catch {
      throw appError.network(`could not download Designfy ${DESIGNFY_TAG} from GitHub`);
    }
    if (!response.ok) {
      throw appError.network(`Designfy release request failed (HTTP ${response.status}). ${accessHint}`);
    }
    return response;
  };
  const release = await request(`${releases}/tags/${DESIGNFY_TAG}`, "application/vnd.github+json");
  const data = await release.json().catch(() => null) as { assets?: Array<{ name: string; id: number }> } | null;
  const download = (name: string): Promise<Response> => {
    const id = Array.isArray(data?.assets) && data.assets.find((entry) => entry?.name === name)?.id;
    if (typeof id !== "number") throw appError.network(`Designfy ${DESIGNFY_TAG} is missing release asset ${name}`);
    return request(`${releases}/assets/${id}`, "application/octet-stream");
  };
  const checksums = parseChecksums(await (await download("SHA256SUMS")).text());
  const expected = checksums[asset];
  if (!expected) throw appError.network(`Designfy SHA256SUMS does not list ${asset}`);
  const bytes = await (await download(asset)).arrayBuffer();
  if (createHash("sha256").update(new Uint8Array(bytes)).digest("hex") !== expected) {
    throw appError.network(`checksum mismatch for ${asset}`);
  }
  return bytes;
}

/** Verifies the download before atomically publishing the executable. */
export async function ensureDesignfyBinary(): Promise<void> {
  if (await hasDesignfyBinary()) return;
  const path = designfyBinaryPath();
  const asset = assetName().replace(/^specsfy-/, "designfy-");
  const bytes = await fetchDesignfyBinary(asset);
  await mkdir(dirname(path), { recursive: true });
  const temporary = await mkdtemp(join(dirname(path), ".download-"));
  try {
    const candidate = join(temporary, executableName);
    await writeFile(candidate, new Uint8Array(bytes), { mode: 0o755 });
    if (!await compatible(candidate)) {
      throw appError.network(`downloaded Designfy does not report version ${DESIGNFY_TAG}`);
    }
    await rename(candidate, path);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
