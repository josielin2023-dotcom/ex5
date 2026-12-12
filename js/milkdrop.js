
const BUTTERCHURN_URL = "https://esm.sh/butterchurn@2.6.7";
const PRESETS_URL = "https://esm.sh/butterchurn-presets@2.4.7";

const canvas = document.getElementById("milkdropCanvas");
const statusText = document.getElementById("milkdropStatus");

const playButton = document.getElementById("milkdropPlay");
const stopButton = document.getElementById("milkdropStop");
const nextButton = document.getElementById("milkdropNext");

let visualizer = null;
let presets = {};
let presetNames = [];

let audioContext = null;
let masterGain = null;
let soundNodes = [];

let animationFrame = null;
let isPlaying = false;

function setStatus(message) {
    if (statusText) statusText.textContent = message;
}

/* =====================================
   01. LOAD MILKDROP
===================================== */

async function initializeMilkDrop() {
    if (visualizer) return true;

    setStatus("LOADING MILKDROP...");

    try {
        const [butterchurnModule, presetModule] =
            await Promise.all([
                import(BUTTERCHURN_URL),
                import(PRESETS_URL)
            ]);

        const butterchurn =
            butterchurnModule.default || butterchurnModule;

        const presetAPI =
            presetModule.default || presetModule;

        if (typeof butterchurn.createVisualizer !== "function") {
            throw new Error("Butterchurn API not found");
        }

        if (typeof presetAPI.getPresets !== "function") {
            throw new Error("MilkDrop presets not found");
        }

        presets = presetAPI.getPresets();
        presetNames = Object.keys(presets);

        if (!presetNames.length) {
            throw new Error("No presets available");
        }

        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

        masterGain = audioContext.createGain();
        masterGain.gain.value = 0.0001;
        masterGain.connect(audioContext.destination);

       const frame = canvas.parentElement;
const rect = frame.getBoundingClientRect();

const dpr = Math.min(window.devicePixelRatio || 1, 2);

const renderWidth = Math.max(1, Math.round(rect.width * dpr));
const renderHeight = Math.max(1, Math.round(rect.height * dpr));

// 同步 Canvas 實際繪圖緩衝區
canvas.width = renderWidth;
canvas.height = renderHeight;

visualizer = butterchurn.createVisualizer(
    audioContext,
    canvas,
    {
        width: renderWidth,
        height: renderHeight,
        pixelRatio: 1,
        textureRatio: 1
    }
);

        visualizer.connectAudio(masterGain);

        changePreset();
        resizeVisualizer();
        startRendering();

        setStatus("MILKDROP READY - VISUALIZER PLAYING");

        return true;

    } catch (error) {
        console.error("MilkDrop loading error:", error);
        setStatus("MILKDROP LOAD ERROR - CHECK INTERNET / WEBGL");
        return false;
    }
}

/* =====================================
   02. CHANGE VISUAL PRESET
===================================== */

function changePreset() {
    if (!visualizer || !presetNames.length) return;

    const randomIndex = Math.floor(
        Math.random() * presetNames.length
    );

    const presetName = presetNames[randomIndex];

    visualizer.loadPreset(
        presets[presetName],
        2.5
    );

    setStatus("MILKDROP : " + presetName);
}

/* =====================================
   03. ORIGINAL SYNTHESIZED DEMO SOUND
   No MP3 required
===================================== */

function createOriginalAudio() {
    if (!audioContext || !masterGain) return;

    stopOriginalAudio();

    masterGain.gain.cancelScheduledValues(
        audioContext.currentTime
    );

    masterGain.gain.setTargetAtTime(
        0.16,
        audioContext.currentTime,
        0.2
    );

    // Original ambient electronic chord
    const notes = [
        { frequency: 110.00, volume: 0.035 },
        { frequency: 164.81, volume: 0.025 },
        { frequency: 220.00, volume: 0.025 },
        { frequency: 261.63, volume: 0.020 },
        { frequency: 329.63, volume: 0.018 },
        { frequency: 440.00, volume: 0.012 }
    ];

    notes.forEach((note, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type =
            index % 2 === 0 ? "sine" : "triangle";

        oscillator.frequency.value = note.frequency;

        gain.gain.value = note.volume;

        oscillator.connect(gain);
        gain.connect(masterGain);

        oscillator.start();

        soundNodes.push(oscillator, gain);
    });

    // Slow electronic pulse
    const pulseOscillator = audioContext.createOscillator();
    const pulseGain = audioContext.createGain();

    pulseOscillator.type = "sine";
    pulseOscillator.frequency.value = 1.2;

    pulseGain.gain.value = 0.025;

    pulseOscillator.connect(pulseGain);
    pulseGain.connect(masterGain.gain);

    pulseOscillator.start();

    soundNodes.push(pulseOscillator, pulseGain);

    // Bass rhythm
    const bass = audioContext.createOscillator();
    const bassGain = audioContext.createGain();

    bass.type = "triangle";
    bass.frequency.value = 55;

    bassGain.gain.value = 0.025;

    bass.connect(bassGain);
    bassGain.connect(masterGain);

    bass.start();

    soundNodes.push(bass, bassGain);

    isPlaying = true;
    setStatus("PLAYING : ORIGINAL SYNTH DEMO");
}

/* =====================================
   04. STOP SOUND
===================================== */

function stopOriginalAudio() {
    soundNodes.forEach(node => {
        try {
            if (typeof node.stop === "function") {
                node.stop();
            }

            node.disconnect();

        } catch (error) {
            // Node already stopped
        }
    });

    soundNodes = [];
    isPlaying = false;
}

/* =====================================
   05. PLAY BUTTON
===================================== */

playButton.addEventListener("click", async () => {
    const ready = await initializeMilkDrop();

    if (!ready || !audioContext) return;

    try {
        await audioContext.resume();

        if (!isPlaying) {
            createOriginalAudio();
        }

    } catch (error) {
        console.error(error);
        setStatus("AUDIO START FAILED");
    }
});

/* =====================================
   06. STOP BUTTON
===================================== */

stopButton.addEventListener("click", () => {
    stopOriginalAudio();

    if (masterGain && audioContext) {
        masterGain.gain.cancelScheduledValues(
            audioContext.currentTime
        );

        masterGain.gain.setTargetAtTime(
            0.0001,
            audioContext.currentTime,
            0.1
        );
    }

    setStatus("DEMO SOUND STOPPED");
});

/* =====================================
   07. NEXT VISUAL BUTTON
===================================== */

nextButton.addEventListener("click", async () => {
    const ready = await initializeMilkDrop();

    if (ready) changePreset();
});

/* =====================================
   08. MILKDROP RENDER LOOP
===================================== */

function startRendering() {
    if (animationFrame !== null) return;

    function render() {
        if (!visualizer) return;

        visualizer.render();

        animationFrame =
            requestAnimationFrame(render);
    }

    render();
}

/* =====================================
   09. RESPONSIVE RESIZE
===================================== */

function resizeVisualizer() {
    if (!visualizer || !canvas) return;

    const frame = canvas.parentElement;

    if (!frame) return;

    const rect = frame.getBoundingClientRect();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));

    if (width <= 1 || height <= 1) return;

    // 重要：更新 Canvas 真正的繪圖尺寸
    if (
        canvas.width !== width ||
        canvas.height !== height
    ) {
        canvas.width = width;
        canvas.height = height;
    }

    // 同步 Butterchurn WebGL Renderer
    visualizer.setRendererSize(width, height);

    // 重新繪製
    visualizer.render();
}

// 視窗尺寸改變時重新調整
window.addEventListener("resize", resizeVisualizer);

const milkdropFrame = document.querySelector(
    ".milkdrop-visualizer-frame"
);

if (window.ResizeObserver && milkdropFrame) {
    const resizeObserver = new ResizeObserver(() => {
        resizeVisualizer();
    });

    resizeObserver.observe(milkdropFrame);
}

// 容器尺寸改變時也重新調整
if (window.ResizeObserver && canvas) {
    const milkdropResizeObserver = new ResizeObserver(() => {
        resizeVisualizer();
    });

    milkdropResizeObserver.observe(canvas);
}

/* =====================================
   10. AUTO START VISUALIZER
===================================== */

initializeMilkDrop();

/* =====================================
   11. CLEANUP
===================================== */

window.addEventListener("beforeunload", () => {
    stopOriginalAudio();

    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
    }

    if (audioContext) {
        audioContext.close();
    }
});
