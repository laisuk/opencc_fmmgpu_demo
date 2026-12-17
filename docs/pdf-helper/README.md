# Browser document extractor

This directory contains the browser build of `pdfium-helper-wasm` from the
[laisuk/pdfium-helper source checkout](https://github.com/laisuk/pdfium-helper/tree/1e3cf0aaea590b4c8bfc726946ca48c16aec27db/crates/pdfium-helper-wasm)
at revision `1e3cf0aaea590b4c8bfc726946ca48c16aec27db`. Its EPUB, DOCX, and ODT
exports use the shared `opencc-office-converter` extractor.

To refresh the assets, build a pinned helper checkout with the WebAssembly target
installed and the version of `wasm-bindgen` specified by the helper crate. This
package was built with `wasm-bindgen` 0.2.117 and the pinned Cargo dependencies.
The offline build staged the helper and extractor crates in a temporary workspace
without the CLI crates. To build from the full helper workspace, run:

```sh
cargo build --locked --release --target wasm32-unknown-unknown -p pdfium-helper-wasm
wasm-bindgen --target web --no-typescript --out-dir target/pdfium-helper-web \
  target/wasm32-unknown-unknown/release/pdfium_helper_wasm.wasm
```

Copy `pdfium_helper_wasm.js` and `pdfium_helper_wasm_bg.wasm` from the same
output directory. Initialize the pair over HTTP and compare all three extraction
exports against the default golden files under
`crates/opencc-office-converter/tests/extraction` before deploying. Refresh the
license and dependency notices when updating the package.

| Asset                        | SHA-256                                                            |
|------------------------------|--------------------------------------------------------------------|
| `pdfium_helper_wasm.js`      | `af35e047237cb7beff7cebf12cfc021d27f58fd141648c1f445b6a4f61af8f9e` |
| `pdfium_helper_wasm_bg.wasm` | `1dd2e813ac017013b0a11f6488f86dfaff4585b2866ecead34c0ff21bd4fcdab` |

The generated helper pair and its notices were copied byte-for-byte from
`opencc-fmmseg-wasm` commit `897701a` (also present at `3b0b181`).
The application-side extraction controller and heading validator derive from
that demo's PDF integration in `0ce32d13000512e49faf2556ca06192444573040`.
The controller now awaits the caller and can use its job cancellation signal.

## PDFium runtime

The Emscripten-generated JS and WASM are a separate pair. Both are copied
byte-for-byte from the original [pdfium-helper browser example](https://github.com/laisuk/pdfium-helper/tree/55c28bd1a5f21b20e9b6198aa64729e464510783/crates/pdfium-helper-wasm/examples/web/vendor/lib).
The accompanying version identifies PDFium 159.0.8152.0. The downstream
`opencc-fmmseg-wasm` README recorded the original runtime hashes, but its
`pdfium.js` was a 211,983-byte formatted copy. Parsing both scripts with Acorn
produced identical syntax trees after excluding source positions and literal
spellings. The downstream WASM was byte-identical to the original. This
distribution uses the original script and its paired WASM.

The classic iframe loader and bridge are from the downstream PDF integration.
The runtime loads on the first PDF operation. The bridge uses the separate
Rust helper for normalization, overlay filtering and optional reflow.

| Runtime asset        |     Bytes | SHA-256                                                            |
|----------------------|----------:|--------------------------------------------------------------------|
| `pdfium/pdfium.js`   |   165,929 | `4fb0a212e4e5856f0cd7a9877365d0f5d04f6efb170a334d764af1524198146a` |
| `pdfium/pdfium.wasm` | 5,590,002 | `8f12dd340d93ce8e46044d74bbb1587eaa7044ef42622fa1072b1b8fb1acfb05` |

PDF extraction processes one file at a time, up to the reference limit of
512 MiB. The browser holds the complete file, a copy in the PDFium heap,
and extracted text. Available browser memory can impose a lower limit.
Cancellation stops the current operation during loading, file reading, or
between pages. Shared initialization can finish in the background. A single
page extraction, Rust reflow, and `OpenCC` conversion run synchronously.
Extraction uses the PDF text layer. Password entry and OCR are unavailable.
