import { hc } from "hono/client";
import type { AppType } from "../../../src/app";

export const api = hc<AppType>("/");
