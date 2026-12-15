if (typeof Uint8Array.fromHex === "undefined") {
	//deno-lint-ignore hugoalh/no-import-dynamic -- Polyfill.
	await import("npm:es-arraybuffer-base64@^1.1.2/Uint8Array.fromHex/auto");
}
if (typeof Uint8Array.prototype.toHex === "undefined") {
	//deno-lint-ignore hugoalh/no-import-dynamic -- Polyfill.
	await import("npm:es-arraybuffer-base64@^1.1.2/Uint8Array.prototype.toHex/auto");
}
export type Base16DecodeAlphabetMode =
	| "consistent"
	| "lower"
	| "mix"
	| "upper";
const decodeAlphabetModes: readonly Base16DecodeAlphabetMode[] = [/* UNIQUE */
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
	 * Mode of handle the alphabet in the input.
	 * @default {"consistent"}
	 */
	alphabet?: Base16DecodeAlphabetMode;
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
	 * Whether the alphabet use lower case instead of upper case in the output.
	 * @default {false}
	 */
	lowercase?: boolean;
	/**
	 * Whether to use separator (i.e.: space) in the output.
	 * @default {false}
	 */
	separator?: boolean;
}
const regexpDecodeAlphabetLower = /^(?:[\da-f]{2})*$/;
const regexpDecodeAlphabetMix = /^(?:[\dA-Fa-f]{2})*$/;
const regexpDecodeAlphabetUpper = /^(?:[\dA-F]{2})*$/;
/**
 * Base16 decoder.
 */
export class Base16Decoder {
	get [Symbol.toStringTag](): string {
		return "Base16Decoder";
	}
	#alphabet: Base16DecodeAlphabetMode;
	#ignoreWhitespace: boolean;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		const {
			alphabet = "consistent",
			ignoreWhitespace = false
		}: Base16DecodeOptions = options;
		if (!decodeAlphabetModes.includes(alphabet)) {
			throw new RangeError(`\`${alphabet}\` is not a valid Base16 decode alphabet mode! Only accept these values: ${decodeAlphabetModes.join(", ")}.`);
		}
		this.#alphabet = alphabet;
		this.#ignoreWhitespace = ignoreWhitespace;
	}
	/**
	 * Mode of handle the alphabet in the input in the Base16 decoder.
	 * @returns {Base16DecodeAlphabetMode}
	 */
	get alphabet(): Base16DecodeAlphabetMode {
		return this.#alphabet;
	}
	/**
	 * Whether to ignore whitespace in the input in the Base16 decoder.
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
		if (
			(this.#alphabet === "consistent" && !(
				regexpDecodeAlphabetLower.test(itemFmt) ||
				regexpDecodeAlphabetUpper.test(itemFmt)
			)) ||
			(this.#alphabet === "lower" && !regexpDecodeAlphabetLower.test(itemFmt)) ||
			(this.#alphabet === "mix" && !regexpDecodeAlphabetMix.test(itemFmt)) ||
			(this.#alphabet === "upper" && !regexpDecodeAlphabetUpper.test(itemFmt))
		) {
			throw new Error(`Encoded data does not exclusively consist of Base16 (${this.#alphabet} alphabet mode)!`);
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
	 * Whether the alphabet use lower case instead of upper case in the output in the Base16 encoder.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#lowercase;
	}
	/**
	 * Whether to use separator (i.e.: space) in the output in the Base16 encoder.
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
	 * Mode of handle the alphabet in the input in the Base16 decoder.
	 * @returns {Base16DecodeAlphabetMode}
	 */
	get alphabet(): Base16DecodeAlphabetMode {
		return this.#base16Decoder.alphabet;
	}
	/**
	 * Whether to ignore whitespace in the input in the Base16 decoder.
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
		let alphabet: Base16DecodeAlphabetMode = this.#base16Decoder.alphabet;
		if (alphabet === "consistent" && this.#bin.length >= 2) {
			switch (this.#bin.match(/[A-Fa-f]/)?.[0]) {
				case "A":
				case "B":
				case "C":
				case "D":
				case "E":
				case "F":
					alphabet = "upper";
					break;
				case "a":
				case "b":
				case "c":
				case "d":
				case "e":
				case "f":
					alphabet = "lower";
					break;
			}
			if (alphabet !== this.#base16Decoder.alphabet) {
				this.#base16Decoder = new Base16Decoder({
					alphabet: alphabet,
					ignoreWhitespace: this.#base16Decoder.ignoreWhitespace
				});
			}
		}
	}
	enqueueToBytes(): Uint8Array {
		this.#guardInstance();
		this.#updateDecoder();
		if (this.#bin.length >= 2) {
			return this.#base16Decoder.decodeToBytes(this.#spliceBin(Math.floor(this.#bin.length / 2) * 2));
		}
		return new Uint8Array();
	}
	enqueueToText(): string {
		return new TextDecoder().decode(this.enqueueToBytes());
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
	transformToBytes(item?: string | Uint8Array): Uint8Array {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToBytes();
	}
	transformToText(item?: string | Uint8Array): string {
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
	 * Whether the alphabet use lower case instead of upper case in the output in the Base16 encoder.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#base16Encoder.lowercase;
	}
	/**
	 * Whether to use separator (i.e.: space) in the output in the Base16 encoder.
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
	enqueueToBytes(): Uint8Array {
		return new TextEncoder().encode(this.enqueueToText());
	}
	enqueueToText(): string {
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
		return "";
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
	transformToBytes(item?: string | Uint8Array): Uint8Array {
		if (typeof item !== "undefined") {
			this.push(item);
		}
		return this.enqueueToBytes();
	}
	transformToText(item?: string | Uint8Array): string {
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
	#hasDecodedByte: boolean = false;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		super({
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array = this.#base16DecoderChunk.transformToBytes(chunk);
					if (result.length > 0) {
						this.#hasDecodedByte = true;
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			},
			flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array = this.#base16DecoderChunk.flushToBytes();
					if (
						!this.#hasDecodedByte ||
						result.length > 0
					) {
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			}
		});
		this.#base16DecoderChunk = new Base16DecoderChunk(options);
	}
	/**
	 * Mode of handle the alphabet in the input in the Base16 decoder.
	 * @returns {Base16DecodeAlphabetMode}
	 */
	get alphabet(): Base16DecodeAlphabetMode {
		return this.#base16DecoderChunk.alphabet;
	}
	/**
	 * Whether to ignore whitespace in the input in the Base16 decoder.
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
	#hasEncodedByte: boolean = false;
	/**
	 * Initialize.
	 * @param {Base16EncodeOptions} [options={}] Base16 encode options.
	 */
	constructor(options: Base16EncodeOptions = {}) {
		super({
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array = this.#base16EncoderChunk.transformToBytes(chunk);
					if (result.length > 0) {
						this.#hasEncodedByte = true;
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			},
			flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array = this.#base16EncoderChunk.flushToBytes();
					if (
						!this.#hasEncodedByte ||
						result.length > 0
					) {
						controller.enqueue(result);
					}
				} catch (error) {
					controller.error(error);
				}
			}
		});
		this.#base16EncoderChunk = new Base16EncoderChunk(options);
	}
	/**
	 * Whether the alphabet use lower case instead of upper case in the output in the Base16 encoder.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#base16EncoderChunk.lowercase;
	}
	/**
	 * Whether to use separator (i.e.: space) in the output in the Base16 encoder.
	 * @returns {boolean}
	 */
	get separator(): boolean {
		return this.#base16EncoderChunk.separator;
	}
}
