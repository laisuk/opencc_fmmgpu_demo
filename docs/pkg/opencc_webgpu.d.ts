/* tslint:disable */
/* eslint-disable */

export interface CustomDictionary {
    slot: string;
    mode: "append" | "override";
    pairs: readonly (readonly [source: string, replacement: string])[];
}
export interface GpuLimits {
    maxBufferSize: number;
    maxStorageBufferBindingSize: number;
}
export interface ConversionStats {
    uploadBytes: number;
    readbackBytes: number;
    workspaceBytes: number;
    hostWaits: number;
    finalWaitMs: number;
    gpuDecodeMs?: number;
    gpuEncodeMs?: number;
    gpuSplitMs?: number;
    gpuFmmMs?: number;
    gpuCompactionMs?: number;
}



export class OpenCCCpu {
    free(): void;
    [Symbol.dispose](): void;
    applyCustomDicts(specs: readonly CustomDictionary[]): void;
    /**
     * Converts an Office or EPUB package using a snapshot of this CPU converter.
     * Use "compat" or "compat-extended" to normalize each fragment before conversion.
     * Providing a DeTofu level applies the built-in fallback after conversion.
     */
    convertOfficeBytes(bytes: Uint8Array, format: string, punctuation: boolean, keep_font: boolean, signal: AbortSignal | undefined, normalization?: string | null, detofu_level?: string | null): Promise<Uint8Array>;
    convertUtf8(bytes: Uint8Array, punctuation?: boolean | null): Uint8Array;
    convert(text: string, punctuation?: boolean | null): string;
    dispose(): void;
    getConfig(): string;
    getPreserveIds(): boolean;
    constructor(config?: string | null);
    /**
     * Opt-in serial stage timing. Normal CPU conversion does not run these measurements.
     */
    profileConversion(text: string, punctuation: boolean): object;
    resetCustomDicts(): void;
    setConfig(name: string): void;
    setPreserveIds(preserve: boolean): void;
    zhoCheck(text: string): number;
}

export class OpenCCGpu {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    applyCustomDicts(specs: readonly CustomDictionary[]): Promise<void>;
    /**
     * Converts an Office or EPUB package using this WebGPU session.
     * Omitting the batching preference retains EPUB-only batching.
     * Use "compat" or "compat-extended" to normalize each fragment before conversion.
     * Providing a DeTofu level applies the built-in fallback after conversion.
     */
    convertOfficeBytes(bytes: Uint8Array, format: string, punctuation: boolean, keep_font: boolean, signal: AbortSignal | undefined, batch_document_fragments?: boolean | null, normalization?: string | null, detofu_level?: string | null): Promise<Uint8Array>;
    convertUtf8(bytes: Uint8Array, punctuation?: boolean | null, exact_readback?: boolean | null, profile?: boolean | null): Promise<Uint8Array>;
    /**
     * Resolves after GPU conversion and final readback. Timestamp queries are opt-in.
     */
    convert(text: string, punctuation?: boolean | null, exact_readback?: boolean | null, profile?: boolean | null): Promise<string>;
    /**
     * Requests WebGPU explicitly. Pass true for a low-power adapter preference.
     */
    static create(config?: string | null, low_power?: boolean | null): Promise<OpenCCGpu>;
    /**
     * Releases this converter. A pending operation must settle first.
     */
    dispose(): void;
    getConfig(): string;
    getPreserveIds(): boolean;
    lastConversionStats(): ConversionStats | undefined;
    limits(): GpuLimits;
    resetCustomDicts(): Promise<void>;
    setConfig(name: string): void;
    setPreserveIds(preserve: boolean): void;
    zhoCheck(text: string): number;
}

export function detofu(text: string, level?: string | null): string;

export function getConfigs(): string[];

export function getDictionarySlots(): string[];

export function isValidConfig(config: string): boolean;

export function maxOfficeInputBytes(): number;

export function normalizeCompat(text: string): string;

export function normalizeCompatExtended(text: string): string;

export function version(): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_opencccpu_free: (a: number, b: number) => void;
    readonly __wbg_openccgpu_free: (a: number, b: number) => void;
    readonly detofu: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly getConfigs: () => [number, number];
    readonly getDictionarySlots: () => [number, number];
    readonly isValidConfig: (a: number, b: number) => number;
    readonly maxOfficeInputBytes: () => number;
    readonly normalizeCompat: (a: number, b: number) => [number, number];
    readonly normalizeCompatExtended: (a: number, b: number) => [number, number];
    readonly opencccpu_applyCustomDicts: (a: number, b: any) => [number, number];
    readonly opencccpu_convert: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly opencccpu_convertOfficeBytes: (a: number, b: any, c: number, d: number, e: number, f: number, g: any, h: number, i: number, j: number, k: number) => any;
    readonly opencccpu_convertUtf8: (a: number, b: any, c: number) => [number, number, number];
    readonly opencccpu_dispose: (a: number) => void;
    readonly opencccpu_getConfig: (a: number) => [number, number, number, number];
    readonly opencccpu_getPreserveIds: (a: number) => [number, number, number];
    readonly opencccpu_new: (a: number, b: number) => [number, number, number];
    readonly opencccpu_profileConversion: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly opencccpu_resetCustomDicts: (a: number) => [number, number];
    readonly opencccpu_setConfig: (a: number, b: number, c: number) => [number, number];
    readonly opencccpu_setPreserveIds: (a: number, b: number) => [number, number];
    readonly opencccpu_zhoCheck: (a: number, b: number, c: number) => [number, number, number];
    readonly openccgpu_applyCustomDicts: (a: number, b: any) => any;
    readonly openccgpu_convert: (a: number, b: number, c: number, d: number, e: number, f: number) => any;
    readonly openccgpu_convertOfficeBytes: (a: number, b: any, c: number, d: number, e: number, f: number, g: any, h: number, i: number, j: number, k: number, l: number) => any;
    readonly openccgpu_convertUtf8: (a: number, b: any, c: number, d: number, e: number) => any;
    readonly openccgpu_create: (a: number, b: number, c: number) => any;
    readonly openccgpu_dispose: (a: number) => [number, number];
    readonly openccgpu_getConfig: (a: number) => [number, number, number, number];
    readonly openccgpu_getPreserveIds: (a: number) => [number, number, number];
    readonly openccgpu_lastConversionStats: (a: number) => [number, number, number];
    readonly openccgpu_limits: (a: number) => [number, number, number];
    readonly openccgpu_resetCustomDicts: (a: number) => any;
    readonly openccgpu_setConfig: (a: number, b: number, c: number) => [number, number];
    readonly openccgpu_setPreserveIds: (a: number, b: number) => [number, number];
    readonly openccgpu_zhoCheck: (a: number, b: number, c: number) => [number, number, number];
    readonly version: () => [number, number];
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___js_sys_aa1cb50b7a915954___Function_fn_wasm_bindgen_f937272851e4d55b___JsValue_____wasm_bindgen_f937272851e4d55b___sys__Undefined___js_sys_aa1cb50b7a915954___Function_fn_wasm_bindgen_f937272851e4d55b___JsValue_____wasm_bindgen_f937272851e4d55b___sys__Undefined_______true_: (a: number, b: number, c: any, d: any) => void;
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___wasm_bindgen_f937272851e4d55b___sys__JsNullable_wgpu_6c3db7badf9d9a88___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f937272851e4d55b___JsError___true_: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___wasm_bindgen_f937272851e4d55b___sys__JsNullable_wgpu_6c3db7badf9d9a88___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f937272851e4d55b___JsError___true__37: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___wasm_bindgen_f937272851e4d55b___sys__JsNullable_wgpu_6c3db7badf9d9a88___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f937272851e4d55b___JsError___true__39: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___wasm_bindgen_f937272851e4d55b___sys__JsNullable_wgpu_6c3db7badf9d9a88___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f937272851e4d55b___JsError___true__40: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_f937272851e4d55b___convert__closures_____invoke___wgpu_6c3db7badf9d9a88___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true_: (a: number, b: number, c: any) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_destroy_closure: (a: number, b: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
