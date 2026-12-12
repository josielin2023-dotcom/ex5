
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

let demoTimer = null;
let demoStep = 0;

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

    const now = audioContext.currentTime;

    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.65, now + 0.5);

    // 1. 復古電子和弦
    const chordNotes = [220, 261.63, 329.63, 392];

    chordNotes.forEach((frequency, index) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.type = index % 2 === 0 ? "sine" : "triangle";
        osc.frequency.value = frequency;

        gain.gain.value = 0.055;

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start();

        soundNodes.push(osc, gain);
    });

    // 2. 低音
    const bass = audioContext.createOscillator();
    const bassGain = audioContext.createGain();

    bass.type = "triangle";
    bass.frequency.value = 55;
    bassGain.gain.value = 0.18;

    bass.connect(bassGain);
    bassGain.connect(masterGain);

    bass.start();

    soundNodes.push(bass, bassGain);

    // 3. 旋律琶音
    const melody = audioContext.createOscillator();
    const melodyGain = audioContext.createGain();

    melody.type = "triangle";
    melodyGain.gain.value = 0;

    melody.connect(melodyGain);
    melodyGain.connect(masterGain);

    melody.start();

    soundNodes.push(melody, melodyGain);

    const notes = [
        523.25, 659.25, 783.99, 659.25,
        587.33, 698.46, 880.00, 698.46,
        523.25, 659.25, 783.99, 1046.50,
        880.00, 783.99, 659.25, 523.25
    ];

    demoStep = 0;

    demoTimer = setInterval(() => {
        if (!audioContext || audioContext.state !== "running") return;

        const time = audioContext.currentTime;
        const frequency = notes[demoStep % notes.length];

        melody.frequency.setTargetAtTime(frequency, time, 0.015);

        melodyGain.gain.cancelScheduledValues(time);
        melodyGain.gain.setValueAtTime(0, time);
        melodyGain.gain.linearRampToValueAtTime(0.14, time + 0.04);
        melodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

        demoStep++;
    }, 400);

    isPlaying = true;

    setStatus("PLAYING : RETRO SYNTH DEMO");
}

/* =====================================
   04. STOP SOUND
===================================== */

ffunction stopOriginalAudio() {

    if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
    }

    soundNodes.forEach(node => {
        try {
            if (typeof node.stop === "function") {
                node.stop();
            }

            node.disconnect();

        } catch (error) {
            // 已停止的節點不再處理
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

        if (audioContext.state !== "running") {
            setStatus("BROWSER BLOCKED AUDIO");
            return;
        }

        if (!isPlaying) {
            createOriginalAudio();
        }

    } catch (error) {
        console.error("Audio error:", error);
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
