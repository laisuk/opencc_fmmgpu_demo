export async function initializeBackend(selection, config, {cpu, gpu}) {
    if (selection === "cpu") return {converter: cpu(config), active: "CPU"};
    if (selection !== "auto" && selection !== "gpu") throw new Error("Unknown backend");
    try {
        return {converter: await gpu(config), active: "WebGPU"};
    } catch (error) {
        if (selection === "gpu") throw error;
        return {converter: cpu(config), active: "CPU", fallback: error};
    }
}
