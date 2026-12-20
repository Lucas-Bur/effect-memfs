import { Effect, type FileSystem } from "effect"
import type { fs, Volume } from "memfs"

import { fromPromise } from "../helpers/promise.js"
import type { ResolvePath } from "../helpers/volume.js"
import { fileType } from "./stat.js"

// Match the shape of `node:fs/promises.readdir(path, { recursive: true })`:
// paths are returned relative to the input, separated by forward slashes, and
// intermediate directories are included. memfs returns relative paths only
// when the input has no trailing slash, so we strip one (keeping the root `/`).
// For root itself, memfs returns absolute paths — we drop the leading `/`.
const stripTrailingSlash = (p: string): string =>
  p === "/" ? p : p.endsWith("/") ? p.slice(0, -1) : p

export const readDirectory =
  (vol: Volume, resolvePath: ResolvePath): FileSystem.FileSystem["readDirectory"] =>
  (path, options) =>
    fromPromise(
      () => {
        const dir = vol.promises.readdir(stripTrailingSlash(resolvePath(path)), {
          recursive: options?.recursive ?? false,
        }) as Promise<string[]>
        return dir.then((entries) => entries.map((e) => (e.startsWith("/") ? e.slice(1) : e)))
      },
      "readDirectory",
      path,
    )

export const readDirectoryEntries =
  (vol: Volume, resolvePath: ResolvePath): FileSystem.FileSystem["readDirectoryEntries"] =>
  (path) =>
    fromPromise(
      () =>
        vol.promises.readdir(resolvePath(path), {
          withFileTypes: true,
          encoding: "utf8",
        }) as Promise<InstanceType<typeof fs.Dirent>[]>,
      "readDirectoryEntries",
      path,
    ).pipe(
      Effect.map((entries) =>
        entries.map((entry) => ({
          name: entry.name.toString(),
          type: fileType(entry),
        })),
      ),
    )
