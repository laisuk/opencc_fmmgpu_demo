# `OpenCC WebGPU` for browsers

See the [WebGPU and WASM API guide](../api-docs/WEBGPU_API.md) for the JavaScript and TypeScript reference.

One WebAssembly module provides a synchronous serial converter and an asynchronous resident WebGPU
converter. Both use the bundled `OpenCC Flat Dictionary Pack` and support the same 24 configurations.
The package has no external `OpenCC` runtime dependencies. The optional demo loads CodeMirror from
esm.sh.

The WASM CPU converter uses `SelectivePaged64` by default, accelerating STCharacters with 64-scalar replacement pages
and retaining Hash for TSCharacters. The previous `SelectiveDenseBmp` policy is available with the Cargo feature
`cpu-selective-dense-bmp` for comparison builds. See the [WASM CPU experiment](../dev-docs/wasm-selective-paged64.md).

## Profile serial CPU conversion

Serve `cpu-profile.html` alongside the browser demo to measure large UTF-8
inputs without CodeMirror. The page includes per-round CPU timings and can
compare a local `opencc-fmmseg-wasm` package using the same settings.
See the [LAN setup and profiling report](../dev-docs/browser-cpu-profiling.md)
in the repository. For controlled Safari builds, use
[the WASM code-generation matrix](../dev-docs/safari-wasm-codegen.md).

## Build and serve

From the repository root, install the `wasm32-unknown-unknown` Rust target and wasm-pack. Build with
stable Rust and `wgpu` 31.x.

```shell
rustup target add wasm32-unknown-unknown
wasm-pack build opencc_webgpu --target web --profile wasm-release --no-opt -- --locked
python -m http.server --bind 127.0.0.1 8000
```

Open [the local demo](http://127.0.0.1:8000/opencc_webgpu/). Serve the files over HTTP on localhost
or HTTPS, with the `.wasm` file served as `application/wasm`. The Windows packaging script
`pwsh -File opencc_webgpu/build.ps1` builds `pkg/` and assembles the demo, generated JavaScript and
TypeScript, WASM, and bundled notices into `target/opencc_webgpu-0.1.0-browser.zip`. Extract the archive
and serve its root to run the demo there.

### GitHub Pages

The repository-root `docs/` directory contains the deployed browser distribution. Engineering
documentation and original upstream notices live in `dev-docs/`.

```powershell
pwsh -File opencc_webgpu/build.ps1 -DeployDocs
# Reuse an existing wasm-pack build.
pwsh -File opencc_webgpu/build.ps1 -PackageOnly -DeployDocs
```

Both commands produce the ZIP and deploy its assets with their original relative paths and a
`.nojekyll` marker. Commit the generated `docs/` tree, including its WASM and JavaScript files,
and select the branch and `/docs` folder as the GitHub Pages source. Omit `-DeployDocs` for normal
packaging. To run the browser suite against the Pages layout, set `OPENCC_CHECK_DEMO=1` and
`OPENCC_CHECK_PAGES=1` in the test runner's environment.

CPU conversion requires browser WebAssembly and works without WebGPU. GPU conversion requires a
secure context, a usable WebGPU adapter, and six storage buffers per shader stage. Neither converter
requires WASM threads, SharedArrayBuffer, or cross-origin isolation.

## Office and EPUB files

Drop an EPUB into the Drop Zone or select it with the file picker. The page
uses the selected CPU or WebGPU backend, configuration, punctuation, Preserve IDS,
and custom dictionaries. It preserves supported font declarations and prepares a
separate download. It keeps the EPUB bytes out of the text editors. The filename
conversion option also applies to EPUB.

Both converter classes offer an asynchronous `convertOfficeBytes` method for
EPUB, DOCX, XLSX, PPTX, ODT, ODS and ODP.

```js
const cancellation = new AbortController();
const converted = await converter.convertOfficeBytes(
    new Uint8Array(await file.arrayBuffer()),
    "epub",
    true,  // punctuation
    true,  // keep supported font declarations
    cancellation.signal,
);
const download = new Blob([converted], {type: "application/epub+zip"});
```

Call `cancellation.abort()` to cancel between package operations. A conversion
already submitted to WebGPU settles before cancellation releases the session.
`maxOfficeInputBytes()` exposes the 64 MiB input limit for checking file size before
reading it. The browser path also limits output to 64 MiB, individual expanded
entries to 16 MiB, total expanded contents to 512 MiB, and the central directory to
16,384 entries. Both compressed archives can coexist in memory with the current
expanded entry and conversion workspace. WebGPU batches consecutive EPUB
entries by default, up to 64 entries or 128 KiB before dictionary expansion and
device limits. Entries that cannot safely share a batch use per-entry
conversion. WASM CPU and other document formats use per-entry conversion.

## JavaScript and TypeScript

```js
import init, {
    OpenCCCpu, OpenCCGpu, getConfigs, getDictionarySlots, isValidConfig,
    normalizeCompat, normalizeCompatExtended, detofu, version
} from "./pkg/opencc_webgpu.js";

await init();

const cpu = new OpenCCCpu("s2t");
try {
    cpu.setPreserveIds(true);
    console.log(cpu.convert("汉字、⿰汉著", true));
} finally {
    cpu.free();
}

const gpu = await OpenCCGpu.create("s2twp");
try {
    const input = new TextEncoder().encode("软件\0𠀀");
    const output = await gpu.convertUtf8(input, true);
    console.log(new TextDecoder("utf-8", {ignoreBOM: true}).decode(output));
} finally {
    gpu.free();
}
```

`convert(text, punctuation?)` accepts a string. `convertUtf8(bytes, punctuation?)` accepts a
`Uint8Array` and returns a new, exact-length `Uint8Array`. The byte API rejects invalid UTF-8 and
preserves embedded NULs and BOMs. Both accept supplementary scalars. Use the byte API when you need
strict validation of the original byte sequence. The string API receives JavaScript strings through
the browser's UTF-8 encoding.

Both converters accept `getConfig()`, `setConfig(config)`, `getPreserveIds()`,
`setPreserveIds(enabled)`, and `zhoCheck(text)`. Detection returns 0 for other text, 1 for
Traditional, and 2 for Simplified. The default configuration is `s2t`, with punctuation and Preserve
IDS off. `getConfigs()`, `isValidConfig(config)`, `getDictionarySlots()`, and `version()` are
module exports. `normalizeCompat(text)`, `normalizeCompatExtended(text)`, and
`detofu(text, level?)` run on the CPU. DeTofu defaults to Extension B and accepts thresholds through
Extension I.

Both GPU conversion methods accept a third parameter `exactReadback` and a fourth parameter
`profile`. Exact readback is the default. It reads the output header followed by the padded logical
result if nonempty. Pass `false` to copy the capacity and logical header in a single readback.
Either mode returns exactly the logical output. Pass `true` for `profile` to request stage timings
on adapters that expose timestamp queries. `lastConversionStats()` reports transfer sizes, retained
workspace, map waits, and available timings. `limits()` reports the device's buffer and storage
binding limits. `OpenCCGpu.create(config, true)` requests a low-power adapter preference.

### Custom dictionaries

```js
// Use await for the GPU methods. The same CPU methods return synchronously.
await gpu.applyCustomDicts([
    {slot: "STPhrases", mode: "append", pairs: [["软件", "軟體𠀀"], ["刪", ""]]},
]);
await gpu.resetCustomDicts();
```

Append uses last-wins semantics for matching keys. Override replaces the selected slot. An empty
replacement deletes a match. Apply multiple slots in a single call by passing multiple
specifications. Custom snapshots and conversion settings belong to each converter, including when
multiple GPU converters share one device.

### Fallback and cleanup

CPU methods throw JavaScript errors. GPU creation, conversion, and dictionary updates reject their
Promises. Synchronous GPU setters and getters may throw. For application-managed fallback, catch
GPU initialization errors and create a CPU converter.

```js
let converter;
try {
    converter = await OpenCCGpu.create("s2t");
} catch (error) {
    console.warn("Using CPU", error);
    converter = new OpenCCCpu("s2t");
}
try {
    console.log(await converter.convert("汉字"));
} finally {
    converter.free();
}
```

Await each GPU operation before starting the next. An overlapping conversion or dictionary update
on the same converter or shared device fails. Settings and `dispose()` fail while that converter
has pending work. `dispose()` releases resources and leaves an unusable wrapper. The generated
`free()` releases the wrapper. If called during a pending operation, the Promise retains its
converter until it settles. Initialize a fresh GPU converter after device loss or a device validation
or allocation error. A capacity rejection is reported before submission for buffers whose bounds
exceed the device limits.

## Demo and implementation

The demo preserves the reference CodeMirror layout, incremental Unicode scalar counts, text
encoding detection, TXT and Markdown opening and saving, statistics, and custom dictionary editor.
Auto attempts WebGPU and falls back to CPU on initialization failure. CPU selection does not query
WebGPU. Switching recreates the backend with the applied dictionary snapshot and current options.
WASM initialization, backend initialization, and awaited conversion have separate timings.

**Open File** loads TXT and Markdown into the input editor and extracts plain text from EPUB,
DOCX, ODT, and PDF. The EPUB, DOCX, and ODT extractor loads on demand and retains paragraph breaks
and reading order. Edit or convert the extracted text with the selected WASM CPU or WebGPU backend.
The extractor reads the whole document and runs synchronously after loading, so large files may
block the page during extraction.

Use the **Drop Zone** for direct conversion with the active backend and applied settings. It
preserves Office and EPUB file formats and leaves the editors and their history intact. For TXT and
Markdown, it detects the input encoding by default and uses the selected encoding when detection is
disabled or inconclusive.

When conversion finishes, select **Download converted file** to save the UTF-8 result, including
empty output. The name ends in `_converted` followed by the original extension. Enable **Convert filename** to convert
the stem using the same settings as the file. The status shows
the backend, configuration, encoding, byte sizes, and time spent converting the file contents.

The bindings live in `opencc_webgpu/src/lib.rs`. Browser device and error-scope management live in
`src/gpu/browser.rs` in the shared engine. Native and browser conversion use the same WGSL, resident
buffer ABI, splitter, FMM plans, and UTF-8 codec. Browser operations await WebGPU buffer mapping, with
queue ordering between GPU stages. Intermediate text stays on the GPU.

## Verification

Generate the differential fixtures and run the local browser harness from the repository root.
Node is used by the test runner to drive an installed Chromium browser.

```powershell
$env:OPENCC_BROWSER_FIXTURE = 'target/browser-reference.tsv'
cargo test --release --test browser_reference
$env:OPENCC_CHECK_DEMO = '1'
$env:OPENCC_BENCHMARK = '1'
node opencc_webgpu/tests/run.mjs
```

Set `OPENCC_BROWSER` to the Chromium executable to override the Windows Chrome default. Set
`OPENCC_ALLOW_NO_GPU=1` to run the CPU and fallback checks on a machine without WebGPU.
The optional benchmark reads ignored corpora from `resources/`. The test runner reports warm
latency, transfer and workspace sizes, final mapping waits, and a separate timestamped series.
See [the browser results](RESULTS.md) for measured data and tested environments.

The demo and encoding detector were adapted from `opencc-fmmseg-wasm` at
`45c4c74fc2f6a42665804ae7b364a84c96e960d6`. The detector retains its original license block.
The distribution includes the engine, dictionary, decoder, and GPU codec notices in `pkg/licenses/`.

### PDF text extraction

Open a PDF from **Open File** to extract its text into the editor, or use the
Drop Zone to extract and convert it directly to a UTF-8 TXT download. Both
paths share the PDF extraction settings. Drop Zone uses the active conversion
backend, settings, and applied dictionaries.

Serve the browser ZIP over HTTP(S) with `.wasm` files served as
`application/wasm`. Deploy the existing package with
`build.ps1 -PackageOnly -DeployDocs`. Keep the complete `pdf-helper/` directory
together. See `pdf-helper/README.md` in the browser distribution for provenance and licenses.
WebGPU requires a secure context and a usable adapter. On ordinary LAN HTTP,
use CPU or the existing automatic backend selection.

PDF extraction uses the text layer. The file is read whole and copied into
PDFium memory. Devices can run out of memory below the 512 MiB input ceiling.
Cancellation is cooperative between pages and discards an in-flight WebGPU
result when it settles. Individual PDFium calls, Rust reflow and CPU conversion
run synchronously.

#### PDF validation

Both **Open PDF to Editor** and **Drop Zone PDF conversion** passed manual
acceptance on a desktop browser and on a physical iPhone running Safari over
LAN HTTP. Local automated Chrome and Edge runs also passed the PDF browser
regressions, including CPU/WebGPU output parity, cancellation, stale-result
protection, and lazy runtime loading.

Public HTTPS deployment validation is deferred until the private repository
is ready for publication. Additional browser and device checks, including
Firefox, macOS Safari, Android Chromium, and large-PDF memory testing on
physical devices, are deferred for this milestone.
