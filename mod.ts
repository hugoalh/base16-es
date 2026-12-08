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
export type Base16DecodeSeparatorMode =
	| "always"
	| "consistent"
	| "mix"
	| "never";
const decodeSeparatorModes: readonly Base16DecodeSeparatorMode[] = [/* UNIQUE */
	"always",
	"consistent",
	"mix",
	"never"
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
	 * Whether the handle mode is stateful.
	 * @default {false}
	 */
	modeStateful?: boolean;
	/**
	 * Mode of handle separator (i.e.: space).
	 * @default {"consistent"}
	 */
	separator?: Base16DecodeSeparatorMode;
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
const regexpDecodeCharacterLower = /^[\da-f]{2}(?: ?[\da-f]{2})*$/u;
const regexpDecodeCharacterUpper = /^[\dA-F]{2}(?: ?[\dA-F]{2})*$/u;
const regexpDecodeSeparatorAlways = /^[\dA-Fa-f]{2}(?: [\dA-Fa-f]{2})*$/u;
const regexpDecodeSeparatorNever = /^(?:[\dA-Fa-f]{2})+$/u;
const regexpDecodeMix = /^[\dA-Fa-f]{2}(?: ?[\dA-Fa-f]{2})*$/u;
/**
 * Base16 decoder.
 */
export class Base16Decoder {
	get [Symbol.toStringTag](): string {
		return "Base16Decoder";
	}
	#character: Base16DecodeCharacterMode;
	#characterDetectedState: boolean = true;
	#separator: Base16DecodeSeparatorMode;
	#separatorDetectedState: boolean = true;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	constructor(options: Base16DecodeOptions = {}) {
		const {
			character = "consistent",
			modeStateful = false,
			separator = "consistent"
		}: Base16DecodeOptions = options;
		if (!decodeCharacterModes.includes(character)) {
			throw new RangeError(`\`${character}\` is not a valid Base16 decode character mode! Only accept these values: ${decodeCharacterModes.join(", ")}.`);
		}
		if (!decodeSeparatorModes.includes(separator)) {
			throw new RangeError(`\`${separator}\` is not a valid Base16 decode separator mode! Only accept these values: ${decodeSeparatorModes.join(", ")}.`);
		}
		this.#character = character;
		this.#separator = separator;
		if (this.#character === "consistent" && modeStateful) {
			this.#characterDetectedState = false;
		}
		if (this.#separator === "consistent" && modeStateful) {
			this.#separatorDetectedState = false;
		}
	}
	/**
	 * Character mode of the Base16 decoder.
	 * @returns {Base16DecodeCharacterMode}
	 */
	get character(): Base16DecodeCharacterMode {
		return this.#character;
	}
	/**
	 * Separator mode of the Base16 decoder.
	 * @returns {Base16DecodeSeparatorMode}
	 */
	get separator(): Base16DecodeSeparatorMode {
		return this.#separator;
	}
	/**
	 * Decode from Base16 to bytes.
	 * @param {string | Uint8Array} item Item that need to decode.
	 * @returns {Uint8Array} A decoded bytes.
	 */
	decodeToBytes(item: string | Uint8Array): Uint8Array {
		const itemFmt: string = (typeof item === "string") ? item : new TextDecoder().decode(item);
		if (itemFmt.length === 0) {
			return Uint8Array.from([]);
		}
		if (!this.#characterDetectedState) {
			switch (itemFmt.match(/[A-Fa-f]/u)?.[0]) {
				case "A":
				case "B":
				case "C":
				case "D":
				case "E":
				case "F":
					this.#character = "upper";
					this.#characterDetectedState = true;
					break;
				case "a":
				case "b":
				case "c":
				case "d":
				case "e":
				case "f":
					this.#character = "lower";
					this.#characterDetectedState = true;
					break;
			}
		}
		if (!this.#separatorDetectedState && itemFmt.length >= 3) {
			this.#separator = (itemFmt.at(2) === " ") ? "always" : "never";
			this.#separatorDetectedState = true;
		}
		if (
			(this.#character === "consistent" && !(
				regexpDecodeCharacterLower.test(itemFmt) ||
				regexpDecodeCharacterUpper.test(itemFmt)
			)) ||
			(this.#character === "lower" && !regexpDecodeCharacterLower.test(itemFmt)) ||
			((
				this.#character === "mix" ||
				this.#separator === "mix"
			) && !regexpDecodeMix.test(itemFmt)) ||
			(this.#character === "upper" && !regexpDecodeCharacterUpper.test(itemFmt)) ||
			(this.#separator === "always" && !regexpDecodeSeparatorAlways.test(itemFmt)) ||
			(this.#separator === "consistent" && !(
				regexpDecodeSeparatorAlways.test(itemFmt) ||
				regexpDecodeSeparatorNever.test(itemFmt)
			)) ||
			(this.#separator === "never" && !regexpDecodeSeparatorNever.test(itemFmt))
		) {
			throw new Error(`Encoded data does not exclusively consist of Base16 (${this.#character} character mode, ${this.#separator} separator mode)!`);
		}
		return Uint8Array.fromHex(itemFmt.replaceAll(" ", ""));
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
	 * Whether the character use lower case instead of upper case.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#lowercase;
	}
	/**
	 * Whether the output contain separator (i.e.: space).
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
			return Array.from(resultCase.matchAll(/../g), (match: RegExpExecArray) => {
				return match[0];
			}).join(" ");
		}
		return resultCase;
	}
}
/**
 * Transform from Base16 encoded bytes stream to bytes stream.
 */
export class Base16DecoderStream extends TransformStream<Uint8Array, Uint8Array> {
	get [Symbol.toStringTag](): string {
		return "Base16DecoderStream";
	}
	#base16Decoder: Base16Decoder;
	#bin: number[] = [];
	#hasDecodedByte: boolean = false;
	#hasSeparator?: boolean;
	/**
	 * Initialize.
	 * @param {Base16DecodeOptions} [options={}] Base16 decode options.
	 */
	//deno-lint-ignore constructor-super -- `super` in `switch` statement.
	constructor(options: Base16DecodeOptions = {}) {
		const { separator = "consistent" }: Base16DecodeOptions = options;
		switch (separator) {
			case "always":
				super({
					transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#bin.push(...Array.from(chunk));
							this.#transformSeparator(controller);
						} catch (error) {
							controller.error(error);
						}
					},
					flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#flushSeparator(controller);
						} catch (error) {
							controller.error(error);
						}
					}
				});
				break;
			case "consistent":
				super({
					transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#bin.push(...Array.from(chunk));
							if (this.#bin.length >= 3) {
								this.#hasSeparator ??= this.#bin.at(2) === 0x20;
								if (this.#hasSeparator) {
									this.#transformSeparator(controller);
								} else {
									this.#transformNoSeparator(controller);
								}
							}
						} catch (error) {
							controller.error(error);
						}
					},
					flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
						this.#hasSeparator ??= this.#bin.at(2) === 0x20;
						if (this.#hasSeparator) {
							this.#flushSeparator(controller);
						} else {
							this.#flushNoSeparator(controller);
						}
					}
				});
				break;
			case "mix":
				super({
					transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#bin.push(...Array.from(chunk));
							if (this.#bin.length >= 2) {
								const binBytes: number[] = this.#bin.filter((byte: number): boolean => {
									return (byte !== 0x20);
								});
								if (binBytes.length % 2 !== 0) {
									binBytes.pop();
								}
								const sliceCursor: number = this.#bin.findLastIndex((byte: number, index: number): boolean => {
									return (byte === binBytes.at(-1) && this.#bin.at(index) === binBytes.at(-2));
								});
								if (sliceCursor !== -1) {
									const slice: number[] = this.#bin.splice(0, sliceCursor + 1);
									if (this.#hasDecodedByte && slice.at(0) === 0x20) {
										slice.shift();
									}
									controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(slice)));
								}
							}
						} catch (error) {
							controller.error(error);
						}
					},
					flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							const slice: number[] = this.#bin.splice(0, this.#bin.length);
							if (this.#hasDecodedByte && slice.at(0) === 0x20) {
								slice.shift();
							}
							controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(slice)));
						} catch (error) {
							controller.error(error);
						}
					}
				});
				break;
			case "never":
				super({
					transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#bin.push(...Array.from(chunk));
							this.#transformNoSeparator(controller);
						} catch (error) {
							controller.error(error);
						}
					},
					flush: (controller: TransformStreamDefaultController<Uint8Array>): void => {
						try {
							this.#flushNoSeparator(controller);
						} catch (error) {
							controller.error(error);
						}
					}
				});
				break;
			default:
				// No need to handle exception here, will catch by `Base16Decoder`.
				super();
		}
		this.#base16Decoder = new Base16Decoder({
			...options,
			modeStateful: true
		});
	}
	#transformNoSeparator(controller: TransformStreamDefaultController<Uint8Array>): void {
		if (this.#bin.length >= 2) {
			controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(this.#bin.splice(0, Math.floor(this.#bin.length / 2) * 2))));
		}
	}
	#flushNoSeparator(controller: TransformStreamDefaultController<Uint8Array>): void {
		controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(this.#bin.splice(0, this.#bin.length))));
	}
	#transformSeparator(controller: TransformStreamDefaultController<Uint8Array>): void {
		if (this.#hasDecodedByte) {
			if (this.#bin.length >= 3) {
				const slice: number[] = this.#bin.splice(0, Math.floor(this.#bin.length / 3) * 3);
				if (slice.at(0) === 0x20) {
					slice.shift();
				} else {
					slice.unshift(0x20);
				}
				controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(slice)));
				this.#hasDecodedByte = true;
			}
		} else {
			if (this.#bin.length >= 2) {
				controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(this.#bin.splice(0, 2 + Math.floor((this.#bin.length - 2) / 3) * 3))));
				this.#hasDecodedByte = true;
			}
		}
	}
	#flushSeparator(controller: TransformStreamDefaultController<Uint8Array>): void {
		const slice: number[] = this.#bin.splice(0, this.#bin.length);
		if (this.#hasDecodedByte) {
			if (slice.at(0) === 0x20) {
				slice.shift();
			} else {
				slice.unshift(0x20);
			}
		}
		controller.enqueue(this.#base16Decoder.decodeToBytes(Uint8Array.from(slice)));
	}
	/**
	 * Character mode of the Base16 decoder.
	 * @returns {Base16DecodeCharacterMode}
	 */
	get character(): Base16DecodeCharacterMode {
		return this.#base16Decoder.character;
	}
	/**
	 * Separator mode of the Base16 decoder.
	 * @returns {Base16DecodeSeparatorMode}
	 */
	get separator(): Base16DecodeSeparatorMode {
		return this.#base16Decoder.separator;
	}
}
/**
 * Transform from bytes stream to Base16 encoded bytes stream.
 */
export class Base16EncoderStream extends TransformStream<Uint8Array, Uint8Array> {
	get [Symbol.toStringTag](): string {
		return "Base16EncoderStream";
	}
	#base16Encoder: Base16Encoder;
	#hasEncodedByte: boolean = false;
	/**
	 * Initialize.
	 * @param {Base16EncodeOptions} [options={}] Base16 encode options.
	 */
	constructor(options: Base16EncodeOptions = {}) {
		const { separator = false }: Base16EncodeOptions = options;
		super(separator ? {
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					const result: Uint8Array = this.#base16Encoder.encodeToBytes(chunk);
					if (result.length > 0) {
						if (this.#hasEncodedByte) {
							const resultAppendSeparator: Uint8Array = new Uint8Array(result.length + 1);
							resultAppendSeparator[0] = 0x20;
							resultAppendSeparator.set(result, 1);
							controller.enqueue(resultAppendSeparator);
						} else {
							controller.enqueue(result);
						}
						this.#hasEncodedByte = true;
					}
				} catch (error) {
					controller.error(error);
				}
			}
		} : {
			transform: (chunk: Uint8Array, controller: TransformStreamDefaultController<Uint8Array>): void => {
				try {
					controller.enqueue(this.#base16Encoder.encodeToBytes(chunk));
				} catch (error) {
					controller.error(error);
				}
			}
		});
		this.#base16Encoder = new Base16Encoder(options);
	}
	/**
	 * Whether the character use lower case instead of upper case.
	 * @returns {boolean}
	 */
	get lowercase(): boolean {
		return this.#base16Encoder.lowercase;
	}
	/**
	 * Whether the output contain separator (i.e.: space).
	 * @returns {boolean}
	 */
	get separator(): boolean {
		return this.#base16Encoder.separator;
	}
}
