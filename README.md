# OpenCC FMMGPU Demo

[![GitHub Pages](https://github.com/laisuk/opencc_fmmgpu_demo/actions/workflows/pages/pages-build-deployment/badge.svg)](https://github.com/laisuk/opencc_fmmgpu_demo/deployments)

This repository hosts the browser-based demonstration of **OpenCC FMMGPU**, a high-performance Chinese conversion engine
supporting WASM CPU and WebGPU acceleration.

The WASM CPU backend uses SelectivePaged64 for STCharacters and Hash for TSCharacters, with support for supplementary Unicode scalars.

## Live Demo

**[Launch OpenCC FMMGPU Demo](https://laisuk.github.io/opencc_fmmgpu_demo/)**

Try it directly in your browser — no installation required.

All text and document processing is performed locally in your browser. No files or text are uploaded to a server.

## Features

- High-performance Simplified and Traditional Chinese conversion.
- WASM CPU and WebGPU acceleration.
- Automatic CPU fallback when WebGPU is unavailable.
- Multiple Chinese conversion configurations, including regional variants.
- Punctuation conversion and Ideographic Description Sequence (IDS) preservation.
- Unicode compatibility normalization and DeTofu processing.
- Custom dictionary support.
- Text and document conversion, including Office documents and EPUB.
- PDF, EPUB, DOCX and ODT text extraction.
- Conversion statistics and throughput reporting.
- Desktop and mobile browser support.
- Light and dark themes.

## Browser Compatibility

The WASM CPU backend works in modern browsers with WebAssembly support.

The WebGPU backend requires a compatible browser, graphics adapter and secure context (HTTPS or localhost). Actual
performance depends on the device, browser and selected conversion configuration.

If WebGPU is unavailable, the WASM CPU backend remains available for local conversion.

Try converting several million Chinese characters to experience the engine's conversion throughput.

## About This Repository

The underlying engine is currently under active development. Its source code may be published separately in the future.

This repository contains the deployable demonstration assets rather than the complete engine source code. Third-party
components remain subject to their respective licenses.

## Deployment

The public demo is deployed from the `docs/` directory via GitHub Pages.

The `docs/` directory contains prepared static deployment assets and is **not** a build workspace. No server-side
conversion service is required.

Deployment configuration:

- Branch: `master`
- Directory: `/docs`
- Hosting: GitHub Pages

For maintenance and deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Licenses

Applicable license files and third-party notices are included in:

- `docs/LICENSE`
- `docs/pkg/licenses/`
- `docs/pdf-helper/`

Third-party components remain subject to their respective licenses. The availability of compiled WASM binaries and
demonstration assets does not imply that the unpublished engine source code is licensed for public use.

All applicable license files and copyright notices must be preserved when redistributing the corresponding components.