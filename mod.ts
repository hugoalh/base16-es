if (typeof Uint8Array.fromHex === "undefined") {
	//deno-lint-ignore hugoalh/no-import-dynamic -- Polyfill.
	await import("npm:es-arraybuffer-base64@^1.1.2/Uint8Array.fromHex/auto");
}
if (typeof Uint8Array.prototype.toHex === "undefined") {
	//deno-lint-ignore hugoalh/no-import-dynamic -- Polyfill.
	await import("npm:es-arraybuffer-base64@^1.1.2/Uint8Array.prototype.toHex/auto");
}
export type Base16DecodeCharacterMode =
	| "consistent"
	| "lower"
	| "mix"
	| "upper";
const decodeCharacterModes: readonly Base16DecodeCharacterMode[] = [/* UNIQUE */
	"consistent",
	"lower",
	"mix",
	"upper"
];
/**
 * Base16 decode options.
 */
export interface Base16DecodeOptions {
	/**
	 * Mode of handle character.
	 * @default {"consistent"}
	 */
	character?: Base16DecodeCharacterMode;
	/**
	 * Whether to ignore whitespace in the input.
	 * @default {false}
	 */
	ignoreWhitespace?: boolean;
}
/**
 * Base16 encode options.
 */
export interface Base16EncodeOptions {
	/**
	 * Whether the character use lower case instead of upper case.
	 * @default {false}
	 */
	lowercase?: boolean;
	/**
	 * Whether the output contain separator (i.e.: space).
	 * @default {false}
	 */
	separator?: boolean;
}
const regexpDecodeCharacterLower = /^(?:[\da-f]{2})+$/;
const regexpDecodeCharacterMix = /^(?:[\dA-Fa-f]{2})+$/;
const regexpDecodeCharacterUpper = /^(?:[\dA-F]{2})+$/;
/**
 * Base16 decoder.
 */
export class Base16Decoder {
	get [Symbol.toStringTag](): string {
		return "Base16Decoder";
	}
	#character: Base16DecodeCharacterMode;
	#ignoreWhitespace: boolean;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		const {
			character = "consistent",
			ignoreWhitespace = false
		}: Base16DecodeOptions = options;
		if (!decodeCharacterModes.includes(character)) {
			throw new RangeError(`\`${character}\` is not a valid Base16 decode character mode! Only accept these values: ${decodeCharacterModes.join(", ")}.`);
		}
		this.#character = character;
		this.#ignoreWhitespace = ignoreWhitespace;
	}
	/**
	 * Character mode of the Base16 decoder.
	 * @returns {Base16DecodeCharacterMode}
	 */
	get character(): Base16DecodeCharacterMode {
		return this.#character;
	}
	/**
	 * Whether the Base16 decoder ignore whitespace in the input.
	 * @returns {boolean}
	 */
	get ignoreWhitespace(): boolean {
		return this.#ignoreWhitespace;
	}
	/**
	 * Decode from Base16 to bytes.
	 * @param {string | Uint8Array} item Item that need to decode.
	 * @returns {Uint8Array} A decoded bytes.
	 */
	decodeToBytes(item: string | Uint8Array): Uint8Array {
		let itemFmt: string = (typeof item === "string") ? item : new TextDecoder().decode(item);
		if (this.#ignoreWhitespace) {
			itemFmt = itemFmt.replaceAll(/\s/g, "");
		}
		if (itemFmt.length === 0) {
			return Uint8Array.from([]);
		}
		if (
			(this.#character === "consistent" && !(
				regexpDecodeCharacterLower.test(itemFmt) ||
				regexpDecodeCharacterUpper.test(itemFmt)
			)) ||
			(this.#character === "lower" && !regexpDecodeCharacterLower.test(itemFmt)) ||
			(this.#character === "mix" && !regexpDecodeCharacterMix.test(itemFmt)) ||
			(this.#character === "upper" && !regexpDecodeCharacterUpper.test(itemFmt))
		) {
			throw new Error(`Encoded data does not exclusively consist of Base16 (${this.#character} character mode)!`);
		}
		return Uint8Array.fromHex(itemFmt);
	}
	/**
	 * Decode from Base16 to text.
	 * @param {string | Uint8Array} item Item that need to decode.
	 * @returns {string} A decoded text.
	 */
	decodeToText(item: string | Uint8Array): string {
		return new TextDecoder().decode(this.decodeToBytes(item));
	}
}
/**
 * Base16 encoder.
 */
export class Base16Encoder {
	get [Symbol.toStringTag](): string {
		return "Base16Encoder";
	}
	#lowercase: boolean;
	#separator: boolean;
	/**
	 * Initialize.
	 * @param {Base16EncodeOptions} [options={}] Base16 encode options.
	 */
	constructor(options: Base16EncodeOptions = {}) {
		const {
			lowercase = false,
			separator = false
		}: Base16EncodeOptions = options;
		this.#lowercase = lowercase;
		this.#separator = separator;
	}
	/**
	 * Whether the Base16 encoder output character use lower case instead of upper case.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#lowercase;
	}
	/**
	 * Whether the Base16 encoder output contain separator (i.e.: space).
	 * @returns {boolean}
	 */
	get separator(): boolean {
		return this.#separator;
	}
	/**
	 * Encode to Base16 bytes.
	 * @param {string | Uint8Array} item Item that need to encode.
	 * @returns {Uint8Array} A Base16 encoded bytes.
	 */
	encodeToBytes(item: string | Uint8Array): Uint8Array {
		return new TextEncoder().encode(this.encodeToText(item));
	}
	/**
	 * Encode to Base16 text.
	 * @param {string | Uint8Array} item Item that need to encode.
	 * @returns {string} A Base16 encoded text.
	 */
	encodeToText(item: string | Uint8Array): string {
		const itemFmt: Uint8Array = (typeof item === "string") ? new TextEncoder().encode(item) : item;
		const result: string = itemFmt.toHex();
		const resultCase: string = this.#lowercase ? result.toLowerCase() : result.toUpperCase();
		if (this.#separator) {
			return Array.from(resultCase.matchAll(/../g), (match: RegExpExecArray): string => {
				return match[0];
			}).join(" ");
		}
		return resultCase;
	}
}
export class Base16DecoderChunk {
	get [Symbol.toStringTag](): string {
		return "Base16DecoderChunk";
	}
	#base16Decoder: Base16Decoder;
	#bin: string = "";
	#done: boolean = false;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		this.#base16Decoder = new Base16Decoder(options);
	}
	/**
	 * Character mode of the Base16 decoder.
	 * @returns {Base16DecodeCharacterMode}
	 */
	get character(): Base16DecodeCharacterMode {
		return this.#base16Decoder.character;
	}
	/**
	 * Whether the Base16 decoder ignore whitespace in the input.
	 * @returns {boolean}
	 */
	get ignoreWhitespace(): boolean {
		return this.#base16Decoder.ignoreWhitespace;
	}
	#guardInstance(): void {
		if (this.#done) {
			throw new ReferenceError(`This instance is flushed and done!`);
		}
	}
	#spliceBin(length: number): string {
		const slice: string = this.#bin.slice(0, length);
		this.#bin = this.#bin.slice(length);
		return slice;
	}
	#updateDecoder(): void {
		let character: Base16DecodeCharacterMode = this.#base16Decoder.character;
		if (character === "consistent" && this.#bin.length >= 2) {
			switch (this.#bin.match(/[A-Fa-f]/u)?.[0]) {
				case "A":
				case "B":
				case "C":
				case "D":
				case "E":
				case "F":
					character = "upper";
					break;
				case "a":
				case "b":
				case "c":
				case "d":
				case "e":
				case "f":
					character = "lower";
					break;
			}
			if (character !== this.#base16Decoder.character) {
				this.#base16Decoder = new Base16Decoder({
					character,
					ignoreWhitespace: this.#base16Decoder.ignoreWhitespace
				});
			}
		}
	}
	enqueueToBytes(): Uint8Array | null {
		this.#guardInstance();
		this.#updateDecoder();
		if (this.#bin.length >= 2) {
			return this.#base16Decoder.decodeToBytes(this.#spliceBin(Math.floor(this.#bin.length / 2) * 2));
		}
		return null;
	}
	enqueueToText(): string | null {
		const result: Uint8Array | null = this.enqueueToBytes();
		return ((result === null) ? null : new TextDecoder().decode(result));
	}
	flushToBytes(): Uint8Array {
		this.#guardInstance();
		this.#updateDecoder();
		this.#done = true;
		return this.#base16Decoder.decodeToBytes(this.#spliceBin(this.#bin.length));
	}
	flushToText(): string {
		return new TextDecoder().decode(this.flushToBytes());
	}
	push(item: string | Uint8Array): void {
		this.#guardInstance();
		this.#bin += (typeof item === "string") ? item : new TextDecoder().decode(item);
		if (this.#base16Decoder.ignoreWhitespace) {
			this.#bin = this.#bin.replaceAll(/\s/g, "");
		}
	}
	transformToBytes(item?: string | Uint8Array): Uint8Array | null {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToBytes();
	}
	transformToText(item?: string | Uint8Array): string | null {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToText();
	}
}
export class Base16EncoderChunk {
	get [Symbol.toStringTag](): string {
		return "Base16EncoderChunk";
	}
	#base16Encoder: Base16Encoder;
	#bin: number[] = [];
	#hasEncodedByte: boolean = false;
	#done: boolean = false;
	/**
	 * Initialize.
	 * @param {Base16EncodeOptions} [options={}] Base16 encode options.
	 */
	constructor(options: Base16EncodeOptions = {}) {
		this.#base16Encoder = new Base16Encoder(options);
	}
	/**
	 * Whether the Base16 encoder output character use lower case instead of upper case.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#base16Encoder.lowercase;
	}
	/**
	 * Whether the Base16 encoder output contain separator (i.e.: space).
	 * @returns {boolean}
	 */
	get separator(): boolean {
		return this.#base16Encoder.separator;
	}
	#guardInstance(): void {
		if (this.#done) {
			throw new ReferenceError(`This instance is flushed and done!`);
		}
	}
	#spliceBin(length: number): Uint8Array {
		return Uint8Array.from(this.#bin.splice(0, length));
	}
	enqueueToBytes(): Uint8Array | null {
		const result: string | null = this.enqueueToText();
		return ((result === null) ? null : new TextEncoder().encode(result));
	}
	enqueueToText(): string | null {
		this.#guardInstance();
		if (this.#bin.length > 0) {
			let result: string = this.#base16Encoder.encodeToText(this.#spliceBin(Math.floor(this.#bin.length / 2) * 2));
			if (this.#base16Encoder.separator) {
				if (this.#hasEncodedByte) {
					result = ` ${result}`;
				} else {
					this.#hasEncodedByte = true;
				}
			}
			return result;
		}
		return null;
	}
	flushToBytes(): Uint8Array {
		return new TextEncoder().encode(this.flushToText());
	}
	flushToText(): string {
		this.#guardInstance();
		this.#done = true;
		let result: string = this.#base16Encoder.encodeToText(this.#spliceBin(this.#bin.length));
		if (this.#base16Encoder.separator) {
			if (this.#hasEncodedByte) {
				result = ` ${result}`;
			} else {
				this.#hasEncodedByte = true;
			}
		}
		return result;
	}
	push(item: string | Uint8Array): void {
		this.#guardInstance();
		const itemFmt: Uint8Array = (typeof item === "string") ? new TextEncoder().encode(item) : item;
		this.#bin.push(...Array.from(itemFmt));
	}
	transformToBytes(item?: string | Uint8Array): Uint8Array | null {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToBytes();
	}
	transformToText(item?: string | Uint8Array): string | null {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToText();
	}
}
/**
 * Transform from Base16 encoded bytes stream to bytes stream.
 */
export class Base16DecoderStream extends TransformStream<Uint8Array, Uint8Array> {
	get [Symbol.toStringTag](): string {
		return "Base16DecoderStream";
	}
	#base16DecoderChunk: Base16DecoderChunk;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		super({
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array | null = this.#base16DecoderChunk.transformToBytes(chunk);
					if (result !== null) {
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			},
			flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					controller.enqueue(this.#base16DecoderChunk.flushToBytes());
				} catch (error) {
					controller.error(error);
				}
			}
		});
		this.#base16DecoderChunk = new Base16DecoderChunk(options);
	}
	/**
	 * Character mode of the Base16 decoder.
	 * @returns {Base16DecodeCharacterMode}
	 */
	get character(): Base16DecodeCharacterMode {
		return this.#base16DecoderChunk.character;
	}
	/**
	 * Whether the Base16 decoder ignore whitespace in the input.
	 * @returns {boolean}
	 */
	get ignoreWhitespace(): boolean {
		return this.#base16DecoderChunk.ignoreWhitespace;
	}
}
/**
 * Transform from bytes stream to Base16 encoded bytes stream.
 */
export class Base16EncoderStream extends TransformStream<Uint8Array, Uint8Array> {
	get [Symbol.toStringTag](): string {
		return "Base16EncoderStream";
	}
	#base16EncoderChunk: Base16EncoderChunk;
	/**
	 * Initialize.
	 * @param {Base16EncodeOptions} [options={}] Base16 encode options.
	 */
	constructor(options: Base16EncodeOptions = {}) {
		super({
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array | null = this.#base16EncoderChunk.transformToBytes(chunk);
					if (result !== null) {
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			},
			flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					controller.enqueue(this.#base16EncoderChunk.flushToBytes());
				} catch (error) {
					controller.error(error);
				}
			}
		});
		this.#base16EncoderChunk = new Base16EncoderChunk(options);
	}
	/**
	 * Whether the Base16 encoder output character use lower case instead of upper case.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#base16EncoderChunk.lowercase;
	}
	/**
	 * Whether the Base16 encoder output contain separator (i.e.: space).
	 * @returns {boolean}
	 */
	get separator(): boolean {
		return this.#base16EncoderChunk.separator;
	}
}
