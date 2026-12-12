
const BUTTERCHURN_URL =
    "https://esm.sh/butterchurn@2.6.7";

const PRESETS_URL =
    "https://esm.sh/butterchurn-presets@2.4.7";

const canvas = document.getElementById("milkdropCanvas");
const originalCanvas = document.getElementById("winampCanvas");
const controls = document.getElementById("milkdropControls");
const statusText = document.getElementById("milkdropStatus");

const playButton = document.getElementById("milkdropPlay");
const stopButton = document.getElementById("milkdropStop");
const nextButton = document.getElementById("milkdropNext");

let butterchurn = null;
let visualizer = null;
let presets = {};
let presetNames = [];

let audioContext = null;
let masterGain = null;
let soundNodes = [];

let animationFrame = null;
let isPlaying = false;

function setStatus(message) {
    statusText.textContent = message;
}

/* =====================================
   1. LOAD BUTTERCHURN
===================================== */

async function initializeMilkDrop() {
    if (visualizer) return;

    setStatus("LOADING MILKDROP...");

    try {
        const [butterchurnModule, presetModule] =
            await Promise.all([
                import(BUTTERCHURN_URL),
                import(PRESETS_URL)
            ]);

        butterchurn =
            butterchurnModule.default || butterchurnModule;

        const presetAPI =
            presetModule.default || presetModule;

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
        masterGain.gain.value = 0.15;

        masterGain.connect(audioContext.destination);

        visualizer = butterchurn.createVisualizer(
            audioContext,
            canvas,
            {
                width: 800,
                height: 300,
                pixelRatio: window.devicePixelRatio || 1,
                textureRatio: 1
            }
        );

        visualizer.connectAudio(masterGain);

        changePreset();

        startRendering();

        setStatus("MILKDROP READY - PRESS PLAY");

    } catch (error) {
        console.error("MilkDrop initialization error:", error);
        setStatus("ERROR: MILKDROP FAILED TO LOAD");
    }
}

/* =====================================
   2. CHANGE VISUAL PRESET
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

    setStatus("PRESET: " + presetName);
}

nextButton.addEventListener("click", async () => {
    await initializeMilkDrop();
    changePreset();
});

/* =====================================
   3. ORIGINAL SYNTHESIZED AUDIO
   No MP3 files or commercial songs
===================================== */

function createOriginalAudio() {
    if (!audioContext || !masterGain) return;

    stopOriginalAudio();

    masterGain.gain.setTargetAtTime(
        0.15,
        audioContext.currentTime,
        0.15
    );

    // Original ambient chord tones
    const frequencies = [
        110,
        164.81,
        220,
        261.63,
        329.63
    ];

    frequencies.forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        const lfo = audioContext.createOscillator();
        const lfoGain = audioContext.createGain();

        oscillator.type =
            index % 2 === 0 ? "sine" : "triangle";

        oscillator.frequency.value = frequency;

        gain.gain.value = 0.035;

        lfo.frequency.value = 0.08 + index * 0.025;
        lfoGain.gain.value = 0.015;

        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);

        oscillator.connect(gain);
        gain.connect(masterGain);

        oscillator.start();
        lfo.start();

        soundNodes.push(oscillator, lfo, gain, lfoGain);
    });

    isPlaying = true;
    setStatus("PLAYING ORIGINAL SYNTH SOUND");
}

/* =====================================
   4. STOP AUDIO
===================================== */

function stopOriginalAudio() {
    soundNodes.forEach(node => {
        try {
            if (typeof node.stop === "function") {
                node.stop();
            }
            node.disconnect();
        } catch (error) {
            // Already stopped
        }
    });

    soundNodes = [];
    isPlaying = false;
}

/* =====================================
   5. PLAY / STOP BUTTONS
===================================== */

playButton.addEventListener("click", async () => {
    await initializeMilkDrop();

    if (!audioContext) return;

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

stopButton.addEventListener("click", () => {
    stopOriginalAudio();

    if (masterGain && audioContext) {
        masterGain.gain.setTargetAtTime(
            0.0001,
            audioContext.currentTime,
            0.1
        );
    }

    setStatus("AUDIO STOPPED");
});

/* =====================================
   6. MILKDROP RENDER LOOP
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
   7. VISUALIZER MODE SWITCH
===================================== */

document.querySelectorAll(".vis-btn").forEach(button => {
    button.addEventListener("click", () => {
        const isMilkDrop =
            button.dataset.mode === "milkdrop";

        canvas.hidden = !isMilkDrop;
        controls.hidden = !isMilkDrop;

        originalCanvas.hidden = isMilkDrop;

        if (isMilkDrop) {
            setStatus(
                "MILKDROP READY - PRESS PLAY"
            );
        }
    });
});

/* =====================================
   8. RESPONSIVE RESIZE
===================================== */

window.addEventListener("resize", () => {
    if (!visualizer || canvas.hidden) return;

    visualizer.setRendererSize(
        Math.max(1, canvas.clientWidth),
        Math.max(1, canvas.clientHeight)
    );
});

/* =====================================
   9. CLEANUP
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
