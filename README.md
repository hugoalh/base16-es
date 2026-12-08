# Base16 (ES)

[**⚖️** MIT](./LICENSE.md)

🔗
[DistBoard @hugoalh](https://hugoalh.github.io/distboard/base16_ecmascript)
● [GitHub](https://github.com/hugoalh/base16-es)
● [JSR](https://jsr.io/@hugoalh/base16)
● [NPM](https://www.npmjs.com/package/@hugoalh/base16)

An ECMAScript module for Base16 encode and decode.

## 🌟 Features

- Support stream encode and decode.

## 🎯 Runtime Targets

Any runtime which support ECMAScript should able to use this; These runtimes are officially supported:

- **[Bun](https://bun.sh/)** >= v1.1.0
- **[Deno](https://deno.land/)** >= v2.1.0
- **[NodeJS](https://nodejs.org/)** >= v20.9.0

## 🛡️ Runtime Permissions

This does not request any runtime permission.

## #️⃣ Entrypoints

| **Name** | **Path** | **Description** |
|:--|:--|:--|
| `.` | `./mod.ts` | Default. |

> [!NOTE]
> - Different runtimes have vary support for the entrypoints, visit the runtime documentation for more information.
> - These are not part of the public APIs hence should not be used:
>   - Benchmark/Test file (e.g.: `example.bench.ts`, `example.test.ts`).
>   - Entrypoint name or path include any underscore prefix (e.g.: `_example.ts`, `foo/_example.ts`).
>   - Identifier/Namespace/Symbol include any underscore prefix (e.g.: `_example`, `Foo._example`).

## 🧩 APIs

- ```ts
  class Base16Decoder {
    constructor(options?: Base16DecodeOptions);
    get character(): Base16DecodeCharacterMode;
    get separator(): Base16DecodeSeparatorMode;
    decodeToBytes(item: string | Uint8Array): Uint8Array;
    decodeToText(item: string | Uint8Array): string;
  }
  ```
- ```ts
  class Base16Encoder {
    constructor(options?: Base16EncodeOptions);
    get lowercase(): boolean;
    get separator(): boolean;
    encodeToBytes(item: string | Uint8Array): Uint8Array;
    encodeToText(item: string | Uint8Array): string;
  }
  ```
- ```ts
  class Base16DecoderStream extends TransformStream<Uint8Array, Uint8Array> {
    constructor(options?: Base16DecodeOptions);
    get character(): Base16DecodeCharacterMode;
    get separator(): Base16DecodeSeparatorMode;
  }
  ```
- ```ts
  class Base16EncoderStream extends TransformStream<Uint8Array, Uint8Array> {
    constructor(options?: Base16EncodeOptions);
    get lowercase(): boolean;
    get separator(): boolean;
  }
  ```
- ```ts
  interface Base16DecodeOptions {
    character?: Base16DecodeCharacterMode;
    modeStateful?: boolean;
    separator?: Base16DecodeSeparatorMode;
  }
  ```
- ```ts
  interface Base16EncodeOptions {
    lowercase?: boolean;
    separator?: boolean;
  }
  ```

> [!NOTE]
> - For the full or prettier documentation, can visit via:
>   - [Deno CLI `deno doc`](https://docs.deno.com/runtime/reference/cli/doc)
>   - [JSR](https://jsr.io/@hugoalh/base16)

## ✍️ Examples

- ```ts
  new Base16Encoder().encodeToText("Many hands make light work.");
  //=> "4D616E792068616E6473206D616B65206C6967687420776F726B2E"
  ```
