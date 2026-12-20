import { it } from "@effect/vitest"
import { Effect, FileSystem } from "effect"

import { layer } from "../src/index.js"
import { expectError } from "./helpers.js"

const TestLayer = layer({
  "/file.txt": "Hello, World!",
  "/empty.txt": "",
  "/sub": null,
})

it.effect("stats a file", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const info = yield* fs.stat("/file.txt")
    expect(info.type).toBe("File")
    expect(info.size).toBe(13n)
    expect(info.dev).toBe(0n)
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("stats a directory", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const info = yield* fs.stat("/sub")
    expect(info.type).toBe("Directory")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("stats empty file", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const info = yield* fs.stat("/empty.txt")
    expect(info.type).toBe("File")
    expect(info.size).toBe(0n)
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("stat nonexistent returns NotFound", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    yield* expectError(fs.stat("/nope.txt"), "NotFound")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("stat root directory returns Directory", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const info = yield* fs.stat("/")
    expect(info.type).toBe("Directory")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("lstat reports a dangling symlink without following it", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    yield* fs.symlink("/missing", "/link")
    expect((yield* fs.lstat("/link")).type).toBe("SymbolicLink")
    yield* expectError(fs.stat("/link"), "NotFound")
  }).pipe(Effect.provide(TestLayer)),
)
