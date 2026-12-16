// "WHY?" in boxes. Every letter stands in its own box, and the boxes touch each other, so two letters next to each
// other share the corners between them. Dragging a corner pulls the boxes with it, and the letters stretch along:
//   corner                -> moves; the letters on both sides of it follow. Shift keeps the drag straight.
//   double-click (not on a corner), or Escape -> the letters go back to normal. Cmd+Z takes back one step.

(() => {

const REACH = { mouse: 16, touch: 28 }; // How close the pointer has to be to a corner, in pixels.
const CORNER_SIZE = { normal: 5, near: 7, held: 8 }; // Half of their width.
const DOUBLE_CLICK = 350; // Milliseconds.
const RESET_TIME = 450;
const UNDO_STEPS = 100;
const STEP_LENGTH = 12; // The outlines are bent piece by piece, each one this long in the design.
const DESIGN = { width: 1440, height: 1024 }; // All corners are measured in the design and stretched with the window.
const MARGIN = { x: 14, y: 17 }; // Around the boxes, so that their corners can be seen whole. Like the typed titles.

const section = document.querySelector(".glyphs");
const svg = section.querySelector("svg");
const letters = section.querySelector(".letters");

// --- Reading the letters ---
// An outline is a ring of points { x, y, in, out }. in and out are the handles towards the point before and after it,
// or null where the line is straight.

function readOutlines(text) {
    const outlines = [];
    let points = [];
    let x = 0, y = 0;
    const add = () => points.push({ x, y, in: null, out: null });
    for (const [, command, rest] of text.matchAll(/([MHVLCZ])([^MHVLCZ]*)/g)) {
        const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
        if (command === "M") {
            points = [];
            outlines.push(points);
            [x, y] = numbers;
            add();
        } else if (command === "H" || command === "V") {
            command === "H" ? [x] = numbers : [y] = numbers;
            add();
        } else if (command === "L" || command === "C") {
            const size = command === "L" ? 2 : 6;
            for (let i = 0; i < numbers.length; i += size) {
                if (command === "C") {
                    points.at(-1).out = { x: numbers[i], y: numbers[i + 1] };
                }
                [x, y] = numbers.slice(i + size - 2, i + size);
                add();
                if (command === "C") {
                    points.at(-1).in = { x: numbers[i + 2], y: numbers[i + 3] };
                }
            }
        } else if (points.length > 1 && getDistance(points[0], points.at(-1)) < 0.01) {
            points[0].in = points.pop().in; // The end is the start.
        }
    }
    return outlines;
}

const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function getPlaceOnLine([a, b, c, d], t) {
    const s = 1 - t;
    const add = (key) => s * s * s * a[key] + 3 * s * s * t * b[key] + 3 * s * t * t * c[key] + t * t * t * d[key];
    return { x: add("x"), y: add("y") };
}

// A ring as many short straight pieces. Even straight lines are cut up, because they bend when the box is pulled.
function cutUp(ring) {
    return ring.flatMap((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const line = [a, a.out ?? between(a, b, 1 / 3), b.in ?? between(a, b, 2 / 3), b];
        const length = getDistance(line[0], line[1]) + getDistance(line[1], line[2]) + getDistance(line[2], line[3]);
        const steps = Math.max(1, Math.ceil(length / STEP_LENGTH));
        return Array.from({ length: steps }, (_, step) => getPlaceOnLine(line, step / steps));
    });
}

// The outlines that overlap from left to right belong to one letter, like the ? and its dot.
const outlines = readOutlines(letters.getAttribute("d")).map((ring) => {
    const xs = ring.flatMap((point) => [point.x, point.in?.x ?? point.x, point.out?.x ?? point.x]);
    return { ring, left: Math.min(...xs), right: Math.max(...xs) };
}).sort((a, b) => a.left - b.left);
const glyphs = [];
for (const outline of outlines) {
    const last = glyphs.at(-1);
    if (last && outline.left < last.right) {
        last.rings.push(outline.ring);
        last.right = Math.max(last.right, outline.right);
    } else {
        glyphs.push({ rings: [outline.ring], left: outline.left, right: outline.right });
    }
}
// Every point is kept as its place in the box of its letter: u from left to right, v from top to bottom, both 0 to 1.
// The top and the bottom are the same for all letters, so that they keep their heights against each other.
for (const glyph of glyphs) {
    glyph.rings = glyph.rings.map(cutUp);
}
const ys = glyphs.flatMap((glyph) => glyph.rings.flat().map((point) => point.y));
const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
for (const glyph of glyphs) {
    const width = glyph.right - glyph.left;
    glyph.rings = glyph.rings.map((ring) => ring.map(({ x, y }) => ({ u: (x - glyph.left) / width, v: (y - top) / (bottom - top) })));
}

// --- The boxes ---
// The corners are two rows, along the top and the bottom. Box i lies between corners i and i + 1 of both rows.
// At the start, the letters stand side by side without gaps and together fill the slide, up to the margin.

function getNormalCorners() {
    const widths = glyphs.map((glyph) => glyph.right - glyph.left);
    const total = widths.reduce((sum, width) => sum + width, 0);
    let x = MARGIN.x;
    const edges = [x, ...widths.map((width) => x += width / total * (DESIGN.width - 2 * MARGIN.x))];
    return {
        top: edges.map((edge) => ({ x: edge, y: MARGIN.y })),
        bottom: edges.map((edge) => ({ x: edge, y: DESIGN.height - MARGIN.y }))
    };
}

const normal = getNormalCorners();
let corners = structuredClone(normal);
const undoSteps = [];
let near = null; // The corner below the pointer, as { row: "top" or "bottom", i }.
let drag = null;
let lastPress = { time: -Infinity };
let resetFrame = null;

function remember() {
    undoSteps.push(structuredClone(corners));
    if (undoSteps.length > UNDO_STEPS) {
        undoSteps.shift();
    }
}

// The place in box i at (u, v): first along the top and the bottom edge, then between them.
function getPlaceInBox(i, u, v) {
    const top = between(corners.top[i], corners.top[i + 1], u);
    const bottom = between(corners.bottom[i], corners.bottom[i + 1], u);
    return between(top, bottom, v);
}

// --- Drawing ---
// The picture is as large as the window, so the corners keep their form when the letters are stretched.

const layers = Object.fromEntries(["boxes", "corners", "near"].map((name) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", `marks-${name}`);
    return [name, path];
}));
// They are drawn together and then blended with the slide (style.css), so that they are white on red and red on white.
const marks = document.createElementNS("http://www.w3.org/2000/svg", "g");
marks.setAttribute("class", "marks");
marks.append(...Object.values(layers));
svg.append(marks);

const getScale = () => ({ x: svg.clientWidth / DESIGN.width, y: svg.clientHeight / DESIGN.height });

function draw() {
    const scale = getScale();
    const on = ({ x, y }) => `${(x * scale.x).toFixed(2)} ${(y * scale.y).toFixed(2)}`;
    const square = ({ x, y }, r) => `M${(x * scale.x - r).toFixed(2)} ${(y * scale.y - r).toFixed(2)}h${2 * r}v${2 * r}h${-2 * r}z`;

    letters.setAttribute("d", glyphs.map((glyph, i) => glyph.rings.map((ring) =>
        `M${ring.map(({ u, v }) => on(getPlaceInBox(i, u, v))).join("L")}Z`).join("")).join(""));

    const { top, bottom } = corners;
    let boxes = `M${top.map(on).join("L")}M${bottom.map(on).join("L")}`;
    top.forEach((corner, i) => boxes += `M${on(corner)}L${on(bottom[i])}`);
    const d = { boxes, corners: "", near: "" };
    for (const row of ["top", "bottom"]) {
        corners[row].forEach((corner, i) => {
            const isNear = near?.row === row && near.i === i;
            d[isNear ? "near" : "corners"] += square(corner, isNear ? CORNER_SIZE[drag ? "held" : "near"] : CORNER_SIZE.normal);
        });
    }
    svg.setAttribute("viewBox", `0 0 ${svg.clientWidth} ${svg.clientHeight}`);
    for (const [name, path] of Object.entries(layers)) {
        path.setAttribute("d", d[name]);
    }
}

// --- Pointer ---

function getPlace(event) {
    const box = svg.getBoundingClientRect(); // Squashed while the page scrolls.
    return { x: (event.clientX - box.left) / box.width * DESIGN.width, y: (event.clientY - box.top) / box.height * DESIGN.height };
}

// The closest corner within reach, or null.
function find(place, isTouch) {
    const scale = getScale();
    let best = null;
    let closest = REACH[isTouch ? "touch" : "mouse"];
    for (const row of ["top", "bottom"]) {
        corners[row].forEach((corner, i) => {
            const distance = Math.hypot((corner.x - place.x) * scale.x, (corner.y - place.y) * scale.y);
            if (distance < closest) {
                closest = distance;
                best = { row, i };
            }
        });
    }
    return best;
}

const keepInside = ({ x, y }) => ({ x: clamp(x, 0, DESIGN.width), y: clamp(y, 0, DESIGN.height) });

function press(event) {
    stopReset();
    const place = getPlace(event);
    const hit = find(place, event.pointerType === "touch");
    const isDouble = event.timeStamp - lastPress.time < DOUBLE_CLICK && Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y) < 10;
    lastPress = { time: isDouble ? -Infinity : event.timeStamp, x: event.clientX, y: event.clientY };
    if (hit) {
        event.preventDefault(); // No text gets selected, which would scroll the page at the edge of the window.
        drag = { ...hit, from: place, start: { ...corners[hit.row][hit.i] }, hasMoved: false, scroll: window.scrollY };
        svg.setPointerCapture(event.pointerId);
    } else if (isDouble) {
        reset();
    }
}

function pull(event) {
    const place = getPlace(event);
    if (!drag.hasMoved) {
        const scale = getScale();
        if (Math.hypot((place.x - drag.from.x) * scale.x, (place.y - drag.from.y) * scale.y) < 3) {
            return; // Only a click.
        }
        drag.hasMoved = true;
        remember();
    }
    let dx = place.x - drag.from.x;
    let dy = place.y - drag.from.y;
    if (event.shiftKey) {
        Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
    }
    // Always from the start of the drag, so nothing adds up. Outside the slide, a corner could get lost.
    corners[drag.row][drag.i] = keepInside({ x: drag.start.x + dx, y: drag.start.y + dy });
}

function release() {
    if (drag?.hasMoved) {
        lastPress.time = -Infinity; // Not the first half of a double-click.
    }
    drag = null;
}

// --- Back to normal ---

function stopReset() {
    cancelAnimationFrame(resetFrame);
    resetFrame = null;
}

function reset() {
    stopReset();
    if (JSON.stringify(corners) === JSON.stringify(normal)) {
        return;
    }
    remember();
    const from = structuredClone(corners);
    const start = performance.now();
    const step = (now) => {
        const passed = reducedMotion.matches ? 1 : clamp((now - start) / RESET_TIME, 0, 1);
        const amount = 1 - (1 - passed) ** 3;
        for (const row of ["top", "bottom"]) {
            corners[row] = from[row].map((corner, i) => between(corner, normal[row][i], amount));
        }
        resetFrame = passed < 1 ? requestAnimationFrame(step) : null;
        draw();
    };
    resetFrame = requestAnimationFrame(step);
}

// --- Events ---

function look(event) {
    near = drag ?? find(getPlace(event), event.pointerType === "touch");
    svg.style.cursor = near ? (drag ? "grabbing" : "grab") : "";
}

svg.addEventListener("pointerdown", (event) => {
    if (event.button === 0 && event.isPrimary) {
        press(event);
        look(event);
        draw();
    }
});
svg.addEventListener("pointermove", (event) => {
    if (!event.isPrimary) {
        return;
    }
    if (drag) {
        pull(event);
    }
    look(event);
    draw();
});
svg.addEventListener("pointerup", (event) => {
    release();
    look(event);
    draw();
});
svg.addEventListener("pointercancel", () => {
    release();
    draw();
});
svg.addEventListener("pointerleave", () => {
    if (!drag) {
        near = null;
        draw();
    }
});
// While a corner is held, the page does not scroll, whatever tries to: a wheel, a trackpad or the browser itself.
window.addEventListener("wheel", (event) => {
    if (drag) {
        event.preventDefault();
    }
}, { passive: false });
window.addEventListener("scroll", () => {
    if (drag && window.scrollY !== drag.scroll) {
        window.scrollTo({ top: drag.scroll, behavior: "instant" });
    }
});

// A finger on a corner drags it, anywhere else it scrolls the page.
svg.addEventListener("touchstart", (event) => {
    if (event.touches.length === 1 && find(getPlace(event.touches[0]), true)) {
        event.preventDefault();
    }
}, { passive: false });

window.addEventListener("keydown", (event) => {
    const box = section.getBoundingClientRect();
    if (Math.abs(box.top) > box.height / 2 || document.querySelector("dialog[open]") || drag) {
        return; // Another slide is in the window.
    }
    if (event.key === "Escape") {
        reset();
    } else if (event.key.toLowerCase() === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey && undoSteps.length > 0) {
        event.preventDefault();
        stopReset();
        corners = undoSteps.pop();
        draw();
    }
});
window.addEventListener("resize", draw);
draw();

})();
