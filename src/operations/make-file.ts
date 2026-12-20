import { Effect, FileSystem, Option, PlatformError } from "effect"
import type { Volume } from "memfs"

import { fromSync } from "../helpers/promise.js"
import { makeInfo } from "./stat.js"

export const makeFile = (vol: Volume) => {
  class FileImpl implements FileSystem.File {
    readonly [FileSystem.FileTypeId]: typeof FileSystem.FileTypeId = FileSystem.FileTypeId
    readonly fd: number
    private readonly append: boolean
    private readonly path: string
    private position: bigint = 0n

    constructor(fd: number, append: boolean, path: string) {
      this[FileSystem.FileTypeId] = FileSystem.FileTypeId
      this.fd = fd
      this.append = append
      this.path = path
    }

    get stat() {
      return Effect.map(
        fromSync(() => vol.fstatSync(this.fd, { bigint: true }), "fstat", this.path),
        makeInfo,
      )
    }

    get sync() {
      return fromSync(() => vol.fsyncSync(this.fd), "fsync", this.path)
    }

    seek(offset: bigint, from: FileSystem.SeekMode) {
      return Effect.suspend(() => {
        const position = from === "start" ? offset : this.position + offset
        if (position < 0n) {
          return Effect.fail(
            PlatformError.badArgument({
              module: "FileSystem",
              method: "seek",
              description: "Cannot seek before the start of the file",
            }),
          )
        }
        this.position = position
        return Effect.succeed(position)
      })
    }

    private readInto(buffer: Uint8Array, method: "read" | "readAlloc", explicit?: bigint) {
      return Effect.suspend(() => {
        const position = explicit ?? this.position
        if (position < 0n) {
          return Effect.fail(
            PlatformError.badArgument({
              module: "FileSystem",
              method,
              description: "Read position must be non-negative",
            }),
          )
        }
        return Effect.map(
          fromSync(
            () => vol.readSync(this.fd, buffer, 0, buffer.length, Number(position)),
            method,
            this.path,
          ),
          (bytesRead) => {
            if (explicit === undefined) {
              this.position = position + BigInt(bytesRead)
            }
            return bytesRead
          },
        )
      })
    }

    read(buffer: Uint8Array, options?: FileSystem.File.ReadOptions) {
      return this.readInto(buffer, "read", options?.position)
    }

    readAlloc(size: number, options?: FileSystem.File.ReadOptions) {
      return fromSync(
        () => {
          if (!Number.isInteger(size) || size < 0) {
            throw new RangeError("size must be a non-negative integer")
          }
          return new Uint8Array(size)
        },
        "readAlloc",
        this.path,
      ).pipe(
        Effect.flatMap((buffer) =>
          Effect.map(this.readInto(buffer, "readAlloc", options?.position), (bytesRead) =>
            bytesRead === 0
              ? Option.none()
              : Option.some(bytesRead === size ? buffer : buffer.slice(0, bytesRead)),
          ),
        ),
      )
    }

    truncate(length?: number) {
      return Effect.map(
        fromSync(() => vol.ftruncateSync(this.fd, length), "ftruncate", this.path),
        () => {
          if (!this.append) {
            const len = BigInt(length ?? 0)
            if (this.position > len) {
              this.position = len
            }
          }
        },
      )
    }

    write(buffer: Uint8Array) {
      return Effect.suspend(() => {
        const position = this.position
        return Effect.map(
          fromSync(
            () => {
              const writePos = this.append ? vol.fstatSync(this.fd).size : Number(position)
              return vol.writeSync(this.fd, buffer, 0, buffer.length, writePos)
            },
            "write",
            this.path,
          ),
          (bytesWritten) => {
            if (!this.append) {
              this.position = position + BigInt(bytesWritten)
            }
            return bytesWritten
          },
        )
      })
    }

    writeAll(buffer: Uint8Array) {
      return this.writeAllChunk(buffer)
    }

    private writeAllChunk(buffer: Uint8Array): Effect.Effect<void, PlatformError.PlatformError> {
      return Effect.suspend(() => {
        const position = this.position
        return Effect.flatMap(
          fromSync(
            () => {
              const writePos = this.append ? vol.fstatSync(this.fd).size : Number(position)
              return vol.writeSync(this.fd, buffer, 0, buffer.length, writePos)
            },
            "writeAll",
            this.path,
          ),
          (bytesWritten) => {
            if (bytesWritten === 0) {
              return Effect.fail(
                PlatformError.systemError({
                  module: "FileSystem",
                  method: "writeAll",
                  _tag: "WriteZero",
                  pathOrDescriptor: this.path,
                  description: "write returned 0 bytes written",
                }),
              )
            }
            if (!this.append) {
              this.position = position + BigInt(bytesWritten)
            }
            return bytesWritten < buffer.length
              ? this.writeAllChunk(buffer.subarray(bytesWritten))
              : Effect.void
          },
        )
      })
    }
  }

  return (fd: number, append: boolean, path: string): FileSystem.File =>
    new FileImpl(fd, append, path)
}
