const form = document.getElementById("profile");
const report = document.getElementById("report");
const copy = document.getElementById("copy");
const run = form.querySelector("button");
const yieldToPage = () => new Promise(resolve => setTimeout(resolve, 0));

const variantsRoot = new URL("../target/wasm-cpu-variants/", import.meta.url);
let buildVariants;
if (new URLSearchParams(location.search).has("variants")) {
    run.disabled = true;
    try {
        const response = await fetch(new URL("manifest.json", variantsRoot), {cache: "no-store"});
        if (!response.ok) throw new Error(`Build manifest returned HTTP ${response.status}`);
        const {variants} = await response.json();
        buildVariants = new Map();
        for (const variant of variants) {
            if (!/^[a-z0-9-]+$/.test(variant.id) || !/^[a-f0-9]{64}$/.test(variant.sha256)
                || !/^[a-f0-9]{64}$/.test(variant.jsSha256)) {
                throw new Error("Invalid profiling build manifest");
            }
            buildVariants.set(variant.id, variant);
            const select = variant.kind === "reference" ? form.elements.referenceBuild : form.elements.variant;
            select.add(new Option(variant.description, variant.id));
        }
        if (!buildVariants.has("baseline")) throw new Error("The build manifest has no baseline");
        form.elements.variant.value = "baseline";
        document.getElementById("variantControls").hidden = false;
        run.disabled = false;
    } catch (error) {
        report.textContent = `Cannot load the CPU build variants: ${error}`;
    }
}

async function loadPackage(build, reference = false) {
    if (!build) {
        return {
            module: reference
                ? await import("./profiling-reference/opencc_fmmseg_wasm.js")
                : await import("./pkg/opencc_webgpu.js")
        };
    }
    const stem = reference ? "opencc_fmmseg_wasm" : "opencc_webgpu";
    const url = name => new URL(`${build.id}/${name}`, variantsRoot);
    const js = url(`${stem}.js`);
    js.searchParams.set("sha256", build.jsSha256);
    const wasm = url(`${stem}_bg.wasm`);
    wasm.searchParams.set("sha256", build.sha256);
    return {module: await import(js.href), wasm};
}

function measure(operation) {
    const start = performance.now();
    const value = operation();
    return {value, ms: performance.now() - start};
}

function latency(samples) {
    const sorted = [...samples].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return {
        samplesMs: samples,
        medianMs: sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2,
        minMs: sorted[0],
        p95Ms: sorted[Math.ceil(sorted.length * .95) - 1],
    };
}

async function benchmark(converter, memory, input, punctuation, samples, stageProfile) {
    const memoryBefore = memory.buffer.byteLength;
    const convert = () => measure(() => converter.convert(input, punctuation));

    await yieldToPage();
    const firstMs = convert().ms;
    const memoryAfterFirst = memory.buffer.byteLength;
    const times = [];
    let output;
    for (let i = 0; i < samples; i++) {
        await yieldToPage();
        const result = convert();
        times.push(result.ms);
        output = result.value;
    }
    const result = {
        firstMs,
        warm: latency(times),
        outputUtf16Units: output.length,
        wasmMemoryBytes: {before: memoryBefore, afterFirst: memoryAfterFirst, afterWarm: memory.buffer.byteLength},
    };

    if (stageProfile) {
        await yieldToPage();
        const measured = measure(() => converter.profileConversion(input, punctuation));
        const {text, ...stages} = measured.value;
        result.stages = {
            ...stages,
            jsWallMs: measured.ms,
            parityWithOrdinaryCall: text === output,
            wasmMemoryAfterProfileBytes: memory.buffer.byteLength,
        };
    }
    return {result, output};
}

copy.onclick = async () => {
    try {
        await navigator.clipboard.writeText(report.textContent);
    } catch {
        // Clipboard access may require HTTPS. Leave the report selectable on LAN HTTP.
        const range = document.createRange();
        range.selectNodeContents(report);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }
};

form.onsubmit = async event => {
    event.preventDefault();
    run.disabled = copy.disabled = true;
    report.textContent = "Reading input…";
    let flatConverter;
    let referenceConverter;
    const result = {
        userAgent: navigator.userAgent,
        origin: location.origin,
        isSecureContext: window.isSecureContext,
        crossOriginIsolated: window.crossOriginIsolated,
        webgpuAvailable: Boolean(navigator.gpu),
    };
    try {
        const settings = new FormData(form);
        const file = settings.get("file");
        const config = settings.get("config").trim();
        const punctuation = settings.has("punctuation");
        const preserveIds = settings.has("ids");
        const samples = Number(settings.get("samples"));
        const engine = settings.get("engine");
        result.settings = {file: file.name, config, punctuation, preserveIds, samples, engine};
        const bytes = await file.arrayBuffer();
        const decode = measure(() => new TextDecoder("utf-8", {fatal: true}).decode(bytes));
        const input = decode.value;
        result.input = {fileBytes: bytes.byteLength, utf16Units: input.length, fileDecodeMs: decode.ms};

        let flatRun;
        if (engine !== "upstream") {
            report.textContent = "Measuring opencc_webgpu WASM CPU…";
            const build = buildVariants?.get(settings.get("variant"));
            if (buildVariants && !build) throw new Error("Select a profiling build");
            if (build) result.flatBuild = build;
            const {module: flat, wasm} = await loadPackage(build);
            const flatInitStart = performance.now();
            const flatWasm = await flat.default(wasm ? {module_or_path: wasm} : undefined);
            const flatInitMs = performance.now() - flatInitStart;
            const flatCreated = measure(() => new flat.OpenCCCpu(config));
            flatConverter = flatCreated.value;
            flatConverter.setPreserveIds(preserveIds);
            flatRun = await benchmark(flatConverter, flatWasm.memory, input, punctuation, samples, true);
            result.flat = {
                version: flat.version(),
                initMs: flatInitMs,
                constructorMs: flatCreated.ms, ...flatRun.result
            };
            flatConverter.free();
            flatConverter = null;
        }

        if (engine !== "flat") {
            report.textContent = "Measuring upstream WASM CPU…";
            const build = buildVariants?.get(settings.get("referenceBuild"));
            if (build) result.upstreamBuild = build;
            const {module: upstream, wasm} = await loadPackage(build, true);
            const upstreamInitStart = performance.now();
            const upstreamWasm = await upstream.default(wasm ? {module_or_path: wasm} : undefined);
            const upstreamInitMs = performance.now() - upstreamInitStart;
            const upstreamCreated = measure(() => new upstream.OpenccWasm(config));
            referenceConverter = upstreamCreated.value;
            referenceConverter.setPreserveIds(preserveIds);
            const upstreamRun = await benchmark(referenceConverter, upstreamWasm.memory, input, punctuation, samples, false);
            result.upstream = {initMs: upstreamInitMs, constructorMs: upstreamCreated.ms, ...upstreamRun.result};
            if (flatRun) result.outputParity = flatRun.output === upstreamRun.output;
        }
    } catch (error) {
        result.error = String(error);
    } finally {
        flatConverter?.free();
        referenceConverter?.free();
        report.textContent = JSON.stringify(result, null, 2);
        copy.disabled = run.disabled = false;
    }
};
