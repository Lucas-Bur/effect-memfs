import { it } from "@effect/vitest"
import { Effect, FileSystem, Option } from "effect"

import { layer } from "../src/index.js"
import { expectError } from "./helpers.js"

const TestLayer = layer({
  "/file.txt": "Hello, World!",
})

const TestLayerEmpty = layer()

it.effect("opens a file for reading", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    const buf = new Uint8Array(5)
    const bytes = yield* fh.read(buf)
    expect(bytes).toBe(5)
    expect(new TextDecoder().decode(buf)).toBe("Hello")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("reads entire file through handle", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    const buf = new Uint8Array(100)
    const bytes = yield* fh.read(buf)
    expect(bytes).toBe(13)
    expect(new TextDecoder().decode(buf.subarray(0, 13))).toBe("Hello, World!")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("readAlloc returns chunks", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    const chunk1 = yield* fh.readAlloc(5)
    expect(chunk1._tag).toBe("Some")
    expect(new TextDecoder().decode(Option.getOrElse(chunk1, () => new Uint8Array()))).toBe("Hello")
    const chunk2 = yield* fh.readAlloc(100)
    expect(chunk2._tag).toBe("Some")
    expect(new TextDecoder().decode(Option.getOrElse(chunk2, () => new Uint8Array()))).toBe(
      ", World!",
    )
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("positioned reads leave the cursor in place", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    yield* fh.seek(2n, "start")
    const buffer = new Uint8Array(5)
    const decoder = new TextDecoder()
    expect(yield* fh.read(buffer, { position: 7n })).toBe(5)
    expect(decoder.decode(buffer)).toBe("World")
    const chunk = yield* fh.readAlloc(2, { position: 0n })
    expect(Option.map(chunk, (value) => decoder.decode(value))).toStrictEqual(Option.some("He"))
    expect(yield* fh.readAlloc(1, { position: 100n })).toStrictEqual(Option.none())
    yield* expectError(fh.read(buffer, { position: -1n }), "BadArgument")
    yield* expectError(fh.seek(-3n, "current"), "BadArgument")
    expect(yield* fh.seek(0n, "current")).toBe(2n)
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("readAlloc at end returns None", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    yield* fh.seek(13n, "start")
    const chunk = yield* fh.readAlloc(5)
    expect(chunk._tag).toBe("None")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("opens a file for writing", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/new.txt", { flag: "w" })
    const data = new TextEncoder().encode("written")
    yield* fh.writeAll(data)
    const content = yield* fs.readFileString("/new.txt")
    expect(content).toBe("written")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("write with append flag", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt", { flag: "a" })
    yield* fh.writeAll(new TextEncoder().encode("!!"))
    const content = yield* fs.readFileString("/file.txt")
    expect(content).toBe("Hello, World!!!")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("seek positions correctly", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    yield* fh.seek(7n, "start")
    const buf = new Uint8Array(5)
    yield* fh.read(buf)
    expect(new TextDecoder().decode(buf)).toBe("World")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("stat through file handle", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt")
    const info = yield* fh.stat
    expect(info.type).toBe("File")
    expect(info.size).toBe(13n)
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("truncate through file handle", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/file.txt", { flag: "r+" })
    yield* fh.truncate(5)
    const content = yield* fs.readFileString("/file.txt")
    expect(content).toBe("Hello")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("open nonexistent returns NotFound", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    yield* expectError(fs.open("/nope.txt"), "NotFound")
  }).pipe(Effect.provide(TestLayer)),
)

it.effect("tracks cursor position when writing with seek and overwrite", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/write-seek.txt", { flag: "w+" })

    yield* fh.write(new TextEncoder().encode("lorem ipsum"))
    yield* fh.write(new TextEncoder().encode(" "))
    yield* fh.write(new TextEncoder().encode("dolor sit amet"))
    let text = yield* fs.readFileString("/write-seek.txt")
    expect(text).toBe("lorem ipsum dolor sit amet")

    yield* fh.seek(-4n, "current")
    yield* fh.write(new TextEncoder().encode("hello world"))
    text = yield* fs.readFileString("/write-seek.txt")
    expect(text).toBe("lorem ipsum dolor sit hello world")

    yield* fh.seek(6n, "start")
    yield* fh.write(new TextEncoder().encode("blabl"))
    text = yield* fs.readFileString("/write-seek.txt")
    expect(text).toBe("lorem blabl dolor sit hello world")
  }).pipe(Effect.provide(TestLayerEmpty)),
)

it.effect("maintains read cursor in append mode (a+)", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/append-read.txt", { flag: "a+" })

    yield* fh.write(new TextEncoder().encode("foo"))
    yield* fh.seek(0n, "start")

    yield* fh.write(new TextEncoder().encode("bar"))
    let text = yield* fs.readFileString("/append-read.txt")
    expect(text).toBe("foobar")

    const chunk1 = yield* fh.readAlloc(3)
    expect(chunk1._tag).toBe("Some")
    expect(new TextDecoder().decode(Option.getOrElse(chunk1, () => new Uint8Array()))).toBe("foo")

    yield* fh.write(new TextEncoder().encode("baz"))
    text = yield* fs.readFileString("/append-read.txt")
    expect(text).toBe("foobarbaz")

    const chunk2 = yield* fh.readAlloc(6)
    expect(chunk2._tag).toBe("Some")
    expect(new TextDecoder().decode(Option.getOrElse(chunk2, () => new Uint8Array()))).toBe(
      "barbaz",
    )
  }).pipe(Effect.provide(TestLayerEmpty)),
)

it.effect("clamps cursor when truncating below it", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/trunc-clamp.txt", { flag: "w+" })

    yield* fh.write(new TextEncoder().encode("lorem ipsum dolor sit amet"))
    yield* fh.truncate(11)

    const cursor = yield* fh.seek(0n, "current")
    expect(cursor).toBe(11n)
  }).pipe(Effect.provide(TestLayerEmpty)),
)

it.effect("keeps cursor when truncating above it", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const fh = yield* fs.open("/trunc-keep.txt", { flag: "w+" })

    yield* fh.write(new TextEncoder().encode("lorem ipsum dolor sit amet"))
    yield* fh.seek(6n, "start")
    yield* fh.truncate(11)

    const cursor = yield* fh.seek(0n, "current")
    expect(cursor).toBe(6n)
  }).pipe(Effect.provide(TestLayerEmpty)),
)
