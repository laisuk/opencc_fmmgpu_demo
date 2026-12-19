# Browser validation and benchmarks

Chrome 158 and Edge 158 passed the browser suite on Windows with an NVIDIA Ampere hardware
adapter. Native release validation identified the local adapter as a GeForce RTX 3060.
The 288 upstream fixture cases cover all 24 configurations, both punctuation settings,
both Preserve IDS settings, and the bundled, appended, and overridden dictionaries.
Each browser validated CPU string and byte output and GPU exact and bounded output against
the upstream reference. Additional checks exercised malformed UTF-8, empty input and output, BOMs,
embedded NULs, supplementary scalars, Small Seal Script, snapshot independence, operation
overlap, disposal, device loss and reinitialization, and explicit fallback with WebGPU unavailable.

The CodeMirror demo passed CPU and GPU conversion, backend switching with an applied custom
dictionary, text-file opening and download preparation, Unicode scalar output counts, and
a 390-pixel mobile viewport. Both browsers passed the final sweep with standard WebGPU settings
and reported hardware adapters. Safari was unavailable on this Windows host.

Release tests passed independently on native Vulkan and DX12. Each backend passed the facade
check and all three GPU plan tests, including 91,447 shipped keys and full ChangFeng and
QuanZhiDuZheShiJiao corpus parity. The native release unit suite and selected CPU integration tests
also passed. Targeted formatting and strict Clippy checks passed for the browser package and
changed core targets. Workspace-wide formatting still flags the existing CLI build script, and
strict all-target Clippy flags existing CPU benchmark lints.

The subsequent [selective scalar lookup WASM experiment](../dev-docs/wasm-selective-paged64.md) compared matched
SelectiveDenseBmp and SelectivePaged64 release packages. Desktop Chrome showed similar latency and linear-memory
capacity. The user-supplied iPhone Safari HTTPS S2T run measured warm medians of 321 ms and 312 ms respectively on a
20,297,814-byte corpus. SelectivePaged64 is now the CPU default for native and WASM.

## Distribution and initialization

The WASM is **2,976,808 bytes**. It compresses to **1,612,522 bytes with gzip** at level 9 and **1,392,463 bytes with
Brotli**. The demo ZIP is approximately **1.60 MiB** including the generated
JavaScript and TypeScript, WASM, notices, and demo files.

The cold browser figures are one observation per browser. WASM initialization includes local
loading and instantiation. CPU initialization includes validating the dictionary. GPU initialization
follows CPU initialization and includes requesting the adapter and device and submitting the
standard dictionary upload using the already validated host snapshot. Configuration planning is lazy.

| Browser    | WASM initialization, ms | CPU initialization, ms | GPU initialization, ms |
|------------|------------------------:|-----------------------:|-----------------------:|
| Chrome 158 |                    26.7 |                   46.2 |                  350.7 |
| Edge 158   |                    31.7 |                   43.2 |                  264.8 |

The browser device exposed a 2,147,483,648-byte buffer limit and a 2,147,483,644-byte storage
binding limit. Both readback modes processed the original 21,651,400-byte 56-books corpus
for `s2t` and `s2twp` in a single conversion per call, with no capacity rejection.

## Chrome warm conversion

The harness uses serial optimized Rust WASM for the CPU comparison. GPU elapsed time includes
awaited mapping and the returned JavaScript string. File loading, backend setup, plan warmup,
parity checks, and editor work are outside the timed interval. Warm samples use no GPU timestamp
queries. Separate GPU converters retain scratch for each readback mode. The 26-byte CPU workload
uses batches of 200 calls to resolve sub-millisecond latency. With seven corpus samples, p95 is
the maximum observed sample.

| Input                     |      Bytes | Samples |  CPU median / min / p95, ms |            GPU exact, ms |          GPU bounded, ms | CPU / exact / bounded, MiB/s |
|---------------------------|-----------:|--------:|----------------------------:|-------------------------:|-------------------------:|-----------------------------:|
| Small synthetic `s2t`     |         26 |      25 |    0.0015 / 0.0005 / 0.0020 |       1.20 / 0.90 / 8.60 |       0.80 / 0.70 / 3.30 |        16.5 / 0.0207 / 0.031 |
| Medium synthetic `s2t`    |     26,000 |      20 |          0.50 / 0.40 / 0.60 |       1.20 / 1.00 / 4.00 |       1.00 / 0.80 / 3.90 |           49.6 / 20.7 / 24.8 |
| ChangFeng `s2t`           |  3,288,254 |       7 |    121.50 / 119.50 / 125.90 |    26.60 / 23.10 / 43.40 |    21.00 / 19.00 / 21.90 |             25.8 / 118 / 149 |
| QuanZhiDuZheShiJiao `s2t` |  7,175,354 |       7 |    264.60 / 256.80 / 269.90 |    48.50 / 47.70 / 67.50 |    47.20 / 45.20 / 55.40 |             25.9 / 141 / 145 |
| 56-books `s2t`            | 21,651,400 |       7 |    843.60 / 787.40 / 871.80 | 118.70 / 114.80 / 126.40 | 120.50 / 116.80 / 125.30 |             24.5 / 174 / 171 |
| 56-books `s2twp`          | 21,651,400 |       7 | 1024.10 / 1001.80 / 1060.30 | 135.90 / 131.80 / 142.70 | 140.00 / 134.30 / 146.00 |             20.2 / 152 / 147 |

## GPU transfers and synchronization

Values separated by a slash are exact and bounded, respectively. Exact used two final maps for
these nonempty outputs and bounded used one. Submit-to-map time overlaps GPU execution and
transfers. Retained workspace covers conversion buffers and staging, excluding persistent
dictionary buffers. Upload bytes cover the packed input.

| Input                     | Upload, bytes |         Readback, bytes | Retained workspace, bytes | Median final submit-to-map, ms |
|---------------------------|--------------:|------------------------:|--------------------------:|-------------------------------:|
| Small synthetic `s2t`     |            28 |                 36 / 44 |             1,044 / 1,060 |                    1.00 / 0.60 |
| Medium synthetic `s2t`    |        26,000 |         26,008 / 36,008 |         378,692 / 388,700 |                    0.90 / 0.70 |
| ChangFeng `s2t`           |     3,288,256 |   3,288,264 / 4,520,888 |   47,459,040 / 48,691,672 |                   13.70 / 8.20 |
| QuanZhiDuZheShiJiao `s2t` |     7,175,356 |  7,175,364 / 10,287,568 | 107,370,168 / 110,482,380 |                  19.30 / 17.70 |
| 56-books `s2t`            |    21,651,400 | 21,651,408 / 29,907,912 | 313,746,920 / 322,003,432 |                  42.60 / 43.70 |
| 56-books `s2twp`          |    21,651,400 | 21,651,900 / 89,723,720 | 583,280,084 / 651,351,912 |                  59.50 / 63.80 |

## Device timestamps

Each entry is the median of five separately profiled exact-readback conversions.
Splitter, FMM, and compaction times sum the relevant passes across all conversion rounds.
Very short passes can appear as zero at the browser's timestamp resolution.

| Input                     | Decode, ms | Splitter, ms | FMM, ms | Compaction, ms | Encode, ms |
|---------------------------|-----------:|-------------:|--------:|---------------:|-----------:|
| Small synthetic `s2t`     |      0.000 |        0.000 |   0.066 |          0.000 |      0.000 |
| Medium synthetic `s2t`    |      0.000 |        0.000 |   0.066 |          0.000 |      0.000 |
| ChangFeng `s2t`           |      0.262 |        0.262 |   4.129 |          0.000 |      0.131 |
| QuanZhiDuZheShiJiao `s2t` |      0.590 |        0.655 |   9.961 |          0.000 |      0.262 |
| 56-books `s2t`            |      2.490 |        3.015 |  36.504 |          0.000 |      0.786 |
| 56-books `s2twp`          |      2.753 |        5.243 |  50.135 |          2.818 |      1.376 |

The browser timings apply to this machine, browser build, and local test workload. The
[existing native benchmark](https://github.com/laisuk/opencc_fmmgpu/blob/HEAD/dev-docs/gpu-resident-utf8-benchmarks.md)
reports serial and parallel
`OpenCC` comparisons and separate Vulkan and DX12 stage timings.

## Browser second-scalar Bloom

Matched release WASM packages used the same compiler, wasm-bindgen 0.2.130,
fixtures, and browser harness. Chrome 158 ran eager then Bloom. Edge 159 ran
Bloom then eager. Both used a hardware NVIDIA Ampere adapter on Windows.
Both packages passed all 288 reference cases per browser with exact and
bounded readback, including custom dictionaries and IDS. The lifecycle tests
also passed for a new second scalar with the same starter and key length,
reset, device loss, and Auto fallback.

The full, unchunked 56-books run used punctuation and 11 warm samples per
case. Times are in milliseconds. Exact readback cells give min / median /
p95. FMM medians came from separate timestamped runs.

| Browser | Config |           Eager exact |           Bloom exact | FMM eager to Bloom | Bounded eager to Bloom median |
|---------|--------|----------------------:|----------------------:|-------------------:|------------------------------:|
| Chrome  | S2T    | 113.3 / 121.5 / 148.7 | 109.7 / 116.5 / 163.4 |       37.1 to 21.4 |                125.2 to 123.4 |
| Chrome  | S2TWP  | 134.1 / 138.5 / 164.2 | 130.7 / 142.2 / 149.6 |       51.7 to 44.4 |                140.9 to 147.1 |
| Edge    | S2T    | 121.0 / 124.9 / 128.5 | 117.9 / 121.5 / 127.5 |       34.7 to 19.7 |                128.9 to 126.8 |
| Edge    | S2TWP  | 132.7 / 135.9 / 140.1 | 130.1 / 133.4 / 142.5 |       45.7 to 38.7 |                141.5 to 144.8 |

The matched eager WASM CPU S2T medians were 698.6 ms in Chrome and 611.7 ms
in Edge. The earlier demo readings of 897.80 ms CPU and 218.70 ms WebGPU
were taken outside this paired harness. Short-input exact medians ranged
from 6.0 to 8.0 ms across both policies. Browser GPU initialization ranged
from 287 to 441 ms across the four sessions. The shared dictionary buffer
grew from 4,503,792 to 4,573,528 bytes. Both readback modes fit within the
2,147,483,644-byte binding limit on the tested device. Tight-limit suffix
omission was covered by the existing core tests.

The browser ships eager hashing by default. Bloom lowered FMM time and
improved the full S2T median on both browsers, but Chrome S2T p95 and
Chrome S2TWP median rose. The bounded control also varied by several
milliseconds across sessions. These measurements support keeping Bloom
as a build-time opt-in while the end-to-end results vary.

Set `OPENCC_BROWSER_PAIR_BLOOM=1` during the WASM release build to select
`ResidentExact`. For comparison builds, generate the web bindings under
`target/browser-pair-eager` and `target/browser-pair-bloom`, set
`OPENCC_BROWSER_PAIR_PACKAGE` to the corresponding policy, and run the
existing browser harness with `OPENCC_BENCHMARK=bloom`.

### Paired Chrome follow-up

Chrome 158 ran the same release WASM packages on the NVIDIA Ampere adapter
with the full, unchunked 56-books corpus and punctuation enabled. For each
configuration, eight paired blocks of 25 warm exact-readback calls gave
200 samples per policy. Policy order was balanced across blocks. Each
block also sampled bounded readback as an eager-hashing control. Every
output matched the WASM CPU reference. FMM medians came from a separate
timestamped pass.

| Config | Eager exact median / p95 (ms) | Bloom exact median / p95 (ms) | FMM median eager to Bloom (ms) |
|--------|------------------------------:|------------------------------:|-------------------------------:|
| S2T    |                 122.9 / 129.4 |                 121.3 / 129.7 |                   30.8 to 26.8 |
| S2TWP  |                 131.1 / 137.3 |                 126.1 / 133.6 |                   33.2 to 28.2 |

The earlier S2T p95 increase did not repeat at its original magnitude.
The paired estimate was +0.3 ms for Bloom, with a 95% block-bootstrap
interval of -4.6 to +3.3 ms. This leaves the direction of the tail effect
uncertain. The bounded S2T control's pooled median also shifted by 3.9 ms
across packages, consistent with timing variation. The earlier S2TWP
median regression did not repeat. Bloom had a lower median in all eight
paired blocks. Eager hashing remains the browser default.
