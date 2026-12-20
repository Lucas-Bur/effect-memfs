import { ByteSize, Effect, type FileSystem, Option } from "effect"
import type { Volume } from "memfs"

import { fromPromise } from "../helpers/promise.js"
import type { ResolvePath } from "../helpers/volume.js"

type MemfsStats = Awaited<ReturnType<Volume["promises"]["stat"]>>

export const fileType = (
  stat: Pick<
    MemfsStats,
    | "isFile"
    | "isDirectory"
    | "isSymbolicLink"
    | "isBlockDevice"
    | "isCharacterDevice"
    | "isFIFO"
    | "isSocket"
  >,
): FileSystem.File.Type =>
  stat.isFile()
    ? "File"
    : stat.isDirectory()
      ? "Directory"
      : stat.isSymbolicLink()
        ? "SymbolicLink"
        : stat.isBlockDevice()
          ? "BlockDevice"
          : stat.isCharacterDevice()
            ? "CharacterDevice"
            : stat.isFIFO()
              ? "FIFO"
              : stat.isSocket()
                ? "Socket"
                : "Unknown"

export const makeInfo = (stat: MemfsStats): FileSystem.File.Info => ({
  type: fileType(stat),
  mtime: Option.fromNullishOr(stat.mtime),
  atime: Option.fromNullishOr(stat.atime),
  birthtime: Option.fromNullishOr(stat.birthtime),
  dev: BigInt(stat.dev),
  rdev: Option.map(Option.fromNullishOr(stat.rdev), BigInt),
  ino: Option.map(Option.fromNullishOr(stat.ino), BigInt),
  mode: Number(stat.mode),
  nlink: Option.map(Option.fromNullishOr(stat.nlink), BigInt),
  uid: Option.map(Option.fromNullishOr(stat.uid), Number),
  gid: Option.map(Option.fromNullishOr(stat.gid), Number),
  size: ByteSize.bytes(stat.size),
  blksize: Option.map(Option.fromNullishOr(stat.blksize), ByteSize.bytes),
  blocks: Option.map(Option.fromNullishOr(stat.blocks), BigInt),
})

const statFactory =
  (method: "stat" | "lstat") =>
  (vol: Volume, resolvePath: ResolvePath): FileSystem.FileSystem["stat"] =>
  (path) =>
    fromPromise(() => vol.promises[method](resolvePath(path), { bigint: true }), method, path).pipe(
      Effect.map(makeInfo),
    )

export const stat = statFactory("stat")
export const lstat = statFactory("lstat")
