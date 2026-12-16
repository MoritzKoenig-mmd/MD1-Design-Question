// Draw tool: the 128kb sketches 4, 5, 7, 8 and 9 as a tool.
// Every sketch is a preset. Its constants are now controls, and each preset keeps the changes made to it.
// It draws into its own <canvas id="draw-canvas"> in index.html, separate from the p5 canvas of the gallery.

const drawCanvas = document.getElementById("draw-canvas");
const DRAW_SPACING = 20; // Space around the pattern in pixels, as much as around the control panel (.controls in style.css).
const DRAW_SLIDER_SHARE = 18.5; // This many sliders would fit into the panel without any space between them.
const DRAW_UNITS = 128; // The sketches are still laid out on a 128 x 128 canvas...
const DRAW_SCALE = drawCanvas.width / DRAW_UNITS; // ...but rendered as large as the canvas in index.html.

// The original values of each sketch.
//   mirrored: true calculates one quarter and repeats it four times (fixed, not a control)
//   ink, ground: color of the squares and the background as [red, green, blue], 0–255
//   speed:  how fast time passes; 1 is one degree per frame
//   size:   width of one square, in units of the 128 x 128 canvas
//   ripple: how quickly the pattern changes from square to square
//   range:  the modulo swings between 0 and this number
//   number: what the modulo is applied to (multiplies it in sketches 4 and 7)
//   full:   shifts the waves up or down, so more or fewer squares are drawn
const DRAW_PRESETS = {
    4: { mirrored: false, ink: [0, 0, 255], ground: [240, 240, 240], speed: 1, size: 2, ripple: 1, range: 20, number: 1 },
    5: { mirrored: true, ink: [255, 0, 0], ground: [240, 240, 240], speed: 1, size: 4, ripple: 1, full: 0 },
    7: { mirrored: true, ink: [0, 0, 0], ground: [255, 255, 0], speed: 1, size: 4, ripple: 1, range: 20, number: 1, full: 0 },
    8: { mirrored: true, ink: [0, 0, 255], ground: [255, 255, 255], speed: 1, size: 2, ripple: 1, range: 15, number: 4 },
    9: { mirrored: true, ink: [0, 0, 255], ground: [255, 255, 255], speed: 1, size: 2, ripple: 1, range: 15, number: 2 }
};

// The rule of each sketch: should the square in column x, row y be drawn?
// `distance` is measured from the center of the grid, `s` holds the preset's settings.
const DRAW_RULES = {
    4: ({ x, y, exactDistance, frame }, s) =>
        hasRemainder((x+1) * (y+1) * s.number, frame + exactDistance * s.ripple, s.range),
    5: ({ x, y, distance, frame }, s) =>
        (sinDeg(frame * 2 + x * y * s.ripple) + cosDeg(frame * distance)) / 2 + s.full > 0,
    7: waveAndModulo,
    8: ({ x, distY, distance, frame }, s) =>
        hasRemainder(s.number, frame + (distance * (x + 1) + distY * x) * s.ripple, s.range),
    9: ({ x, y, distance, frame }, s) =>
        hasRemainder(s.number, frame * 3 + distance * (x + 1) * (y + 1) * s.ripple, s.range)
};

function waveAndModulo({ x, y, distance, frame }, s) {
    const wave = (sinDeg(frame * 2 + x * y * s.ripple) + cosDeg(frame * (x + 1) ** 2 / 20) + sinDeg(frame * distance)) / 3;
    return wave + s.full > 0 && hasRemainder(distance * s.number, frame + distance * s.ripple, s.range);
}

function hasRemainder(value, phase, range) {
    // The modulo itself swings between 0 and range. Modulo 0 gives NaN, which counts as "no".
    const modulo = Math.floor((sinDeg(phase) + 1) / 2 * range);
    return Boolean(value % modulo);
}

function sinDeg(degrees) {
    return Math.sin(degrees * Math.PI / 180);
}

function cosDeg(degrees) {
    return Math.cos(degrees * Math.PI / 180);
}

function toCssColor([red, green, blue]) {
    return `rgb(${red}, ${green}, ${blue})`;
}

function snapToPixel(value) {
    return Math.round(value * DRAW_SCALE) / DRAW_SCALE;
}

function fitSquareSize(size) {
    // The nearest size that fills a quarter of the canvas with whole squares; otherwise they
    // would be cut off at the edge or overlap along the mirror axis.
    const half = DRAW_UNITS / 2;
    return half / Math.round(half / size);
}

// Draws one frame of a preset, in units of the 128 x 128 canvas.
function drawPattern(context, preset, settings, frame) {
    const { size, ink, ground, mirrored } = settings;
    const rule = DRAW_RULES[preset];
    // A mirrored pattern only calculates the top left quarter.
    const amount = Math.round((mirrored ? DRAW_UNITS / 2 : DRAW_UNITS) / size);

    context.fillStyle = toCssColor(ground);
    context.fillRect(0, 0, DRAW_UNITS, DRAW_UNITS);
    context.fillStyle = toCssColor(ink);

    for (let x = 0; x < amount; x++) {
        for (let y = 0; y < amount; y++) {
            const distX = x - amount / 2;
            const distY = y - amount / 2;
            const exactDistance = Math.sqrt(distX * distX + distY * distY);
            const distance = Math.round(exactDistance);
            if (!rule({ x, y, distY, exactDistance, distance, frame }, settings)) {
                continue;
            }
            // Edges are snapped to pixels of the enlarged canvas, so no gaps appear between squares.
            const px = snapToPixel(x * size);
            const py = snapToPixel(y * size);
            const w = snapToPixel((x + 1) * size) - px;
            const h = snapToPixel((y + 1) * size) - py;
            context.fillRect(px, py, w, h);
            if (mirrored) {
                const mx = DRAW_UNITS - px - w;
                const my = DRAW_UNITS - py - h;
                context.fillRect(mx, py, w, h);
                context.fillRect(px, my, w, h);
                context.fillRect(mx, my, w, h);
            }
        }
    }
}

// The sliders for the pattern. A slider is hidden when the preset has no such setting.
const DRAW_SLIDERS = {
    speed: { label: "Fast", min: 0.25, max: 5 },
    size: { label: "Chunky", min: 1, max: 6 },
    ripple: { label: "Ripple", min: 0.5, max: 5 },
    range: { label: "Stripy", min: 8, max: 40 },
    number: { label: "Glitch", min: 1, max: 20 },
    full: { label: "Full", min: -0.4, max: 0.4 }
};

// Beyond these values a pattern mostly turns into one flat color. Some sketches reach that point
// sooner or later than others, so they replace the range given in DRAW_SLIDERS.
const DRAW_LIMITS = {
    8: { size: { max: 4 }, range: { min: 6 } },
    9: { range: { min: 6 } }
};

function getDrawLimits(preset, key) {
    const { min, max } = DRAW_SLIDERS[key];
    return { min, max, ...DRAW_LIMITS[preset]?.[key] };
}

// How much red, green and blue light goes into the mix of a color.
const DRAW_LIGHTS = ["Red", "Green", "Blue"];

// Builds the controls inside `controls` and places the canvas next to them. Returns { show, hide, layout }.
// `controls` and the canvas both sit in `section`, which is as large as the window.
function createDrawTool(controls, section) {
    // Each preset has its own copy of the settings, so changes stay with it.
    const settingsByPreset = {};
    for (const key of Object.keys(DRAW_PRESETS)) {
        settingsByPreset[key] = { ...DRAW_PRESETS[key] };
    }
    let preset = "4";
    let settings = settingsByPreset[preset];
    let isVisible = false;
    let frameRequest; // The next scheduled drawFrame, so hiding the tool can cancel it.
    let lastDrawn = 0; // When the last frame was drawn, in milliseconds.
    const context = drawCanvas.getContext("2d");
    let time = 0; // Takes the place of frameCount, so the speed can change without a jump.

    function drawFrame(now) {
        // Runs for every screen refresh while the tool is visible, but draws at most 60 times per second
        // like p5 does, so the animation is not faster on 120 Hz screens.
        frameRequest = requestAnimationFrame(drawFrame);
        if (now - lastDrawn < 1000 / 60 - 5) {
            return;
        }
        lastDrawn = now;
        time += settings.speed;
        context.setTransform(DRAW_SCALE, 0, 0, DRAW_SCALE, 0, 0);
        drawPattern(context, preset, settings, time);
        drawCanvas.style.borderColor = toCssColor(settings.ground); // Otherwise blue squares would melt into the blue section.
    }

    // The panel only has sliders, without names. From top to bottom: the sketch, red, green and blue of the squares,
    // red, green and blue of the background, and the settings from DRAW_SLIDERS.
    // Double-clicking a slider sets it back to the original sketch.
    const presets = Object.keys(DRAW_PRESETS);

    function addSlider(options, onInput, onReset) {
        const slider = new BoxSlider(options).parent(controls).input(() => onInput(slider.value()));
        slider.slider.removeAttribute("title"); // The name is only there for screen readers.
        slider.slider.addEventListener("dblclick", () => {
            onReset();
            showSettings();
        });
        return slider;
    }

    // The first slider jumps from sketch to sketch.
    const presetSlider = addSlider({ label: "Sketch", min: 0, max: presets.length - 1, value: 0 }, (value) => {
        if (presets[value] !== preset) {
            choosePreset(presets[value]);
        }
    }, () => choosePreset(presets[0]));
    presetSlider.slider.step = 1;

    const lights = {};
    for (const [target, name] of [["ink", "Squares"], ["ground", "Background"]]) {
        // A new array every time, so the original values in DRAW_PRESETS stay untouched.
        const mix = (i, light) => {
            settings[target] = settings[target].with(i, Math.round(light));
        };
        lights[target] = DRAW_LIGHTS.map((light, i) =>
            addSlider({ label: `${name}: ${light}`, min: 0, max: 255, value: 0 }, (value) => mix(i, value),
                () => mix(i, DRAW_PRESETS[preset][target][i])));
    }

    const sliders = {};
    for (const key of Object.keys(DRAW_SLIDERS)) {
        sliders[key] = addSlider({ ...DRAW_SLIDERS[key], value: DRAW_SLIDERS[key].min }, (value) => {
            settings[key] = key === "size" ? fitSquareSize(value) : value;
        }, () => {
            settings[key] = DRAW_PRESETS[preset][key];
        });
    }

    function choosePreset(key) {
        preset = key;
        settings = settingsByPreset[key];
        time = 0;
        showSettings();
    }

    function showSettings() {
        // Make all sliders match the current preset's settings.
        presetSlider.value(presets.indexOf(preset));
        for (const target of Object.keys(lights)) {
            lights[target].forEach((slider, i) => slider.value(settings[target][i]));
        }
        for (const key of Object.keys(sliders)) {
            // Only the sliders that change something in this sketch are there. The others share the space.
            const isUsed = key in settings;
            sliders[key].element.elt.style.display = isUsed ? "" : "none";
            if (isUsed) {
                sliders[key].setLimits(getDrawLimits(preset, key));
                sliders[key].value(settings[key]);
            }
        }
    }

    function layout() {
        // The largest square that fits right of the control panel, or below it on narrow screens.
        // There is the same space between it, the panel and the edges of the window.
        // Measured from the section's corner, because the section moves when the page scrolls.
        const panel = controls.elt.parentElement;
        panel.style.top = panel.style.height = "";
        const sectionBox = section.getBoundingClientRect();
        const panelBox = controls.elt.getBoundingClientRect();
        const free = { left: panelBox.right - sectionBox.left + DRAW_SPACING, top: DRAW_SPACING };
        const isBelow = sectionBox.width - free.left < 300;
        if (isBelow) {
            free.left = DRAW_SPACING;
            free.top = panelBox.bottom - sectionBox.top + DRAW_SPACING;
        }
        const width = sectionBox.width - free.left - DRAW_SPACING;
        const height = sectionBox.height - free.top - DRAW_SPACING;
        const size = Math.max(DRAW_UNITS, Math.min(width, height));
        const top = sectionBox.height - size - DRAW_SPACING;
        drawCanvas.style.width = `${size}px`;
        drawCanvas.style.height = `${size}px`;
        drawCanvas.style.left = `${isBelow ? (sectionBox.width - size) / 2 : sectionBox.width - size - DRAW_SPACING}px`;
        drawCanvas.style.top = `${top}px`;
        if (!isBelow) {
            // The first slider begins at the top of the canvas, and the last one ends at its bottom.
            panel.style.top = `${top}px`;
            panel.style.height = `${size}px`;
        }
        panel.style.setProperty("--slider", `${panel.offsetHeight / DRAW_SLIDER_SHARE}px`);
    }

    showSettings();
    layout();

    return {
        show() {
            if (!isVisible) {
                isVisible = true;
                frameRequest = requestAnimationFrame(drawFrame);
            }
        },
        hide() {
            isVisible = false;
            cancelAnimationFrame(frameRequest);
        },
        layout
    };
}
