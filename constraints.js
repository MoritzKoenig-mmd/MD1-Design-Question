// Two quotes on red slides. They are set like normal text, and the whole text always fills exactly the space it has.
// Limitations: they come from outside. Four walls push in from the edges, and the text has to fit what is left.
// Constraints: they are chosen. Words can be struck out, and the fewer are left, the larger and stronger they get.

(() => {

// How the text is set, in parts of the font size. "loose" is the normal text from the design, "tight" is for
// capital letters that fill the slide like the titles. "above" and "below" belong to the first and the last line.
const SETTING = {
    loose: { above: 0.969, line: 1.21, below: 0.241, stretch: 1 },
    tight: { above: 0.74, line: 0.85, below: 0.013, stretch: 2 }
};
const LETTER_SPACING = -0.023;
const FLOW_TIME = 70; // How slowly the words move to their new places, in milliseconds.

const mix = (a, b, amount) => a + (b - a) * amount;
const unit = () => window.innerWidth / 1440; // Like --u in style.css.

// Calls step(milliseconds since the last time) on every frame for as long as it returns true.
function makeLoop(step) {
    let last = null;
    const run = (now) => {
        const passed = reducedMotion.matches ? Infinity : Math.min(now - last, 50);
        last = now;
        if (step(passed)) {
            requestAnimationFrame(run);
        } else {
            last = null;
        }
    };
    return () => {
        if (last === null) {
            last = performance.now();
            requestAnimationFrame(run);
        }
    };
}

// Where a pointer is on a slide, also while the slide is squashed.
function getPoint(event, art) {
    const box = art.getBoundingClientRect();
    return { x: (event.clientX - box.left) * art.offsetWidth / box.width, y: (event.clientY - box.top) * art.offsetHeight / box.height };
}

// Escape belongs to the slide that fills most of the window.
function onEscape(section, action) {
    window.addEventListener("keydown", (event) => {
        const box = section.getBoundingClientRect();
        if (event.key === "Escape" && !document.querySelector("dialog[open]") && Math.abs(box.top) < box.height / 2) {
            action();
        }
    });
}

// --- Text that fills a space ---
// Every word is its own element, so that it can move. The lines get broken so that the letters keep their
// proportions as well as possible, and then all of them are stretched a little until they fill the space.

class FlowText {
    constructor(quote) {
        this.words = [...quote.querySelectorAll("p")].flatMap((paragraph, i) => this.split(paragraph, i));
        quotePen.font = '700 100px "Inter"'; // The pen from page.js, the same font as in style.css.
        this.space = quotePen.measureText(" ").width + LETTER_SPACING * 100;
        for (const word of this.words) {
            const size = quotePen.measureText(word.text);
            word.width = size.width + word.text.length * LETTER_SPACING * 100;
            word.before = -size.actualBoundingBoxLeft; // The empty space in front of the letters...
            word.after = size.width - size.actualBoundingBoxRight + LETTER_SPACING * 100; // ...and behind them.
            this.baseline = 50 + (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2;
        }
        quote.classList.add("flowing");
    }

    split(paragraph, index) {
        const words = [];
        let isOpen = false; // Whether the next letters still belong to the last word.
        for (const node of [...paragraph.childNodes]) {
            for (const piece of node.textContent.match(/\s+|\S+/g) ?? []) {
                if (!piece.trim()) {
                    isOpen = false;
                    continue;
                }
                if (!isOpen) {
                    words.push({ text: "", paragraph: index, limit: null, now: null });
                }
                isOpen = true;
                const word = words.at(-1);
                word.text += piece.toUpperCase();
                word.limit ??= node.dataset?.limit ?? null;
            }
        }
        paragraph.replaceChildren(...words.flatMap((word) => {
            word.element = document.createElement("span");
            word.element.textContent = word.text;
            return [word.element, " "];
        }));
        return words;
    }

    // Breaks the words into lines that are not longer than this.
    breakLines(words, longest, keepParagraphs) {
        const lines = [];
        for (const word of words) {
            const line = lines.at(-1);
            const isNew = !line || (keepParagraphs && line.words.at(-1).paragraph !== word.paragraph);
            if (isNew || line.width + this.space + word.width > longest + 0.01) {
                lines.push({ words: [word], width: word.width });
            } else {
                line.words.push(word);
                line.width += this.space + word.width;
            }
        }
        return lines;
    }

    // The best way to break the words into 1, 2, 3... lines: the one with the shortest lines.
    getLayouts(words, keepParagraphs) {
        const least = Math.max(...words.map((word) => word.width));
        const layouts = [];
        for (let count = 1; count <= words.length; count++) {
            let low = least;
            let high = words.reduce((sum, word) => sum + word.width + this.space, 0);
            if (this.breakLines(words, high, keepParagraphs).length > count) {
                continue; // The paragraphs alone need more lines.
            }
            for (let i = 0; i < 16; i++) {
                const middle = (low + high) / 2;
                if (this.breakLines(words, middle, keepParagraphs).length > count) {
                    low = middle;
                } else {
                    high = middle;
                }
            }
            const lines = this.breakLines(words, high, keepParagraphs);
            if (lines.length === count) {
                layouts.push({ lines, width: Math.max(...lines.map((line) => line.width)) });
            }
            if (high - least < 0.1) {
                break; // Shorter lines are not possible.
            }
        }
        return layouts;
    }

    // Sends all words of the layouts to their places in this space. tightness: 0 = normal text, 1 = like a title.
    fill(layouts, space, tightness = 0) {
        const set = Object.fromEntries(Object.keys(SETTING.loose).map((key) => [key, mix(SETTING.loose[key], SETTING.tight[key], tightness)]));
        const getSize = ({ lines, width }) => ({
            across: space.width / width, // Both are the scale of letters that are 100 pixels large.
            down: space.height / (set.above + (lines.length - 1) * set.line + set.below) / 100
        });
        const getCost = (layout) => {
            const { across, down } = getSize(layout);
            return Math.abs(Math.log(down / across / set.stretch));
        };
        const layout = layouts.reduce((best, other) => getCost(other) < getCost(best) ? other : best);
        const { across, down } = getSize(layout);
        layout.lines.forEach((line, i) => {
            const before = line.words[0].before;
            const inked = line.width - before - line.words.at(-1).after;
            const scale = mix(across, space.width / inked, tightness); // In a title, every line is as long as the others.
            const y = space.y + (set.above + i * set.line) * down * 100;
            let x = space.x - before * scale * tightness;
            for (const word of line.words) {
                word.goal = { x, y, across: scale, down };
                x += (word.width + this.space) * scale;
            }
        });
    }

    // Squeezes a word flat where it is.
    remove(word) {
        const { x, y, across, down } = word.goal;
        word.goal = { x, y: y - 36 * down, across, down: 0 };
    }

    // One step closer to the goals. Returns whether there is still some way to go.
    move(passed) {
        const share = 1 - Math.exp(-passed / FLOW_TIME);
        let isMoving = false;
        for (const word of this.words) {
            const { goal, element } = word;
            const now = word.now ??= { ...goal }; // The first time, they are already there.
            for (const key of Object.keys(goal)) {
                const isScale = key === "across" || key === "down";
                now[key] += (goal[key] - now[key]) * share;
                if (Math.abs(goal[key] - now[key]) < (isScale ? 0.0005 : 0.05)) {
                    now[key] = goal[key];
                } else {
                    isMoving = true;
                }
            }
            element.style.transform = `translate(${now.x.toFixed(2)}px, ${now.y.toFixed(2)}px) scale(${now.across.toFixed(4)}, ${now.down.toFixed(4)}) translateY(${-this.baseline}px)`;
            element.style.visibility = now.down > 0 ? "" : "hidden";
        }
        return isMoving;
    }
}

// --- Limitations ---
// Budget, time, technology and material each have a wall at one edge. They show a little while the mouse is on the
// slide. Pull a wall, or click its word in the quote. Double-click a wall (or press Escape) to let it go back.

const WALL = { peek: 22, gap: 28, click: 0.24, least: 0.16, time: 60 };
// peek: how much of a wall shows at first. gap: from a wall to the text. click: how far a wall comes with a click, as a
// part of the window. least: how much of the window is always left. time: how slowly the walls move.

function setupLimits(section) {
    const art = section.querySelector(".slide-art");
    const text = new FlowText(section.querySelector(".flow"));
    const layouts = text.getLayouts(text.words, true);
    const hasNoMouse = window.matchMedia("(hover: none)");
    let isHovered = false;

    const walls = [...section.querySelectorAll(".wall")].map((element) => {
        const { side } = element.dataset;
        return { element, side, isUpright: side === "left" || side === "right", label: element.querySelector("span"),
            line: measureQuoteLine(element.textContent.trim().toUpperCase()), size: 0, goal: 0, // goal: where it was pulled to.
            words: text.words.filter((word) => word.limit === side) };
    });
    const wallAt = Object.fromEntries(walls.map((wall) => [wall.side, wall]));
    const opposite = { left: "right", right: "left", top: "bottom", bottom: "top" };
    const getLength = (wall) => wall.isUpright ? art.offsetWidth : art.offsetHeight;
    const getPeek = () => clamp(WALL.peek * unit(), 16, 34);
    const isPeeking = () => isHovered || hasNoMouse.matches || walls.some((wall) => wall.grip);

    function pull(wall, size) {
        const length = getLength(wall);
        const most = length * (1 - WALL.least) - Math.max(wallAt[opposite[wall.side]].goal, getPeek()) - 2 * WALL.gap * unit();
        wall.goal = clamp(size, 0, most);
        wake();
    }

    function toggle(wall) {
        pull(wall, wall.goal > 0 ? 0 : getLength(wall) * WALL.click);
    }

    const wake = makeLoop((passed) => {
        const share = 1 - Math.exp(-passed / WALL.time);
        let isMoving = false;
        for (const wall of walls) {
            const goal = Math.max(wall.goal, isPeeking() ? getPeek() : 0);
            wall.size += (goal - wall.size) * share;
            if (Math.abs(goal - wall.size) < 0.1) {
                wall.size = goal;
            } else {
                isMoving = true;
            }
        }
        draw();
        return text.move(passed) || isMoving;
    });

    function draw() {
        const width = art.offsetWidth;
        const height = art.offsetHeight;
        const size = Object.fromEntries(walls.map((wall) => [wall.side, wall.size]));
        for (const wall of walls) {
            // The walls at the top and the bottom go all the way across, the others stand between them.
            const long = wall.isUpright ? height - size.top - size.bottom : width;
            const pad = Math.min(14 * unit(), wall.size * 0.2);
            const { style } = wall.element;
            style.width = `${wall.isUpright ? wall.size : width}px`;
            style.height = `${wall.isUpright ? long : wall.size}px`;
            style.top = wall.isUpright ? `${size.top}px` : "";
            // The name is stretched until it fills the wall.
            const turn = { left: `translate(0, ${long}px) rotate(-90deg)`, right: `translate(${wall.size}px, 0) rotate(90deg)` }[wall.side] ?? "";
            const { line } = wall;
            wall.label.style.transform = `${turn} translate(${pad}px, ${pad}px)`
                + ` scale(${(long - 2 * pad) / line.width}, ${Math.max(wall.size - 2 * pad, 0) / line.height}) translate(${line.left}px, ${line.ascent - line.baseline}px)`;
            wall.words.forEach((word) => {
                word.element.classList.toggle("marked", wall.goal > 0 || isPeeking());
                word.element.setAttribute("aria-pressed", wall.goal > 0);
            });
        }
        // The text starts at its place in the design and only moves when a wall gets too close.
        const u = unit();
        const gap = Math.max(WALL.gap * u, 8);
        const left = Math.max(90 * u, size.left + gap);
        const right = Math.max(90 * u, size.right + gap);
        const top = Math.max(50 * u, size.top + gap);
        const bottom = Math.max(50 * u, size.bottom + gap);
        text.fill(layouts, { x: left, y: top, width: width - left - right, height: height - top - bottom });
    }

    for (const wall of walls) {
        const { element, side } = wall;
        const getInside = (event) => {
            const { x, y } = getPoint(event, art);
            return { left: x, right: art.offsetWidth - x, top: y, bottom: art.offsetHeight - y }[side];
        };
        element.addEventListener("pointerdown", (event) => {
            if (event.button === 0) {
                element.setPointerCapture(event.pointerId);
                wall.grip = { from: wall.size - getInside(event) };
            }
        });
        element.addEventListener("pointermove", (event) => {
            if (wall.grip) {
                pull(wall, wall.grip.from + getInside(event));
            }
        });
        for (const type of ["pointerup", "pointercancel"]) {
            element.addEventListener(type, () => {
                wall.grip = null;
                if (wall.goal < getPeek() * 1.6) {
                    wall.goal = 0; // Close enough to the edge.
                }
                wake();
            });
        }
        element.addEventListener("dblclick", () => pull(wall, 0));
        wall.words.forEach((word, i) => {
            word.element.classList.add("limit");
            word.element.setAttribute("role", "button");
            word.element.tabIndex = i === 0 ? 0 : -1;
            word.element.addEventListener("click", () => toggle(wall));
            word.element.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggle(wall);
                }
            });
        });
    }

    art.addEventListener("pointermove", (event) => {
        if (!isHovered && event.pointerType !== "touch") {
            isHovered = true;
            wake();
        }
    });
    art.addEventListener("pointerleave", () => {
        isHovered = false;
        wake();
    });
    onEscape(section, () => walls.forEach((wall) => pull(wall, 0)));
    window.addEventListener("resize", () => {
        walls.forEach((wall) => pull(wall, wall.goal)); // They may be too large for the new window.
    });
    wake();
}

// --- Constraints ---
// Click a word or drag over several to strike them out. When the pointer is let go they are gone, and the others take
// their space. The last word cannot be struck out: a click on it (or Escape) brings the whole quote back.

const TIGHT_AT = 0.85; // When this share of the words is gone, the rest is set like a title.

function setupConstraints(section) {
    const art = section.querySelector(".slide-art");
    const text = new FlowText(section.querySelector(".flow"));
    let kept = text.words;
    let layouts = [];
    let struck = new Set(); // The words that will be gone when the pointer is let go.
    let last = null; // Where the pointer was while it is pressed.
    let pointer = null; // Where the mouse is.

    const wake = makeLoop((passed) => text.move(passed));

    function choose(words) {
        kept = words;
        layouts = text.getLayouts(words, words.length > text.words.length / 2);
        fit();
    }

    function fit() {
        const u = unit();
        const focus = 1 - (kept.length - 1) / (text.words.length - 1); // 0 = the whole quote, 1 = one word.
        const x = mix(90, 14, focus) * u;
        const y = mix(50, 17, focus) * u;
        const bottom = mix(14, 17, focus) * u;
        text.fill(layouts, { x, y, width: art.offsetWidth - 2 * x, height: art.offsetHeight - y - bottom }, Math.min(focus / TIGHT_AT, 1));
        text.words.filter((word) => !kept.includes(word) && word.goal.down > 0).forEach((word) => text.remove(word));
        aim();
        wake();
    }

    function getWord({ x, y }) {
        return kept.find(({ goal, width }) => x >= goal.x - 12 * goal.across && x <= goal.x + (width + 12) * goal.across
            && y >= goal.y - 92 * goal.down && y <= goal.y + 20 * goal.down);
    }

    // Shows the line through the word below the mouse already before the click.
    function aim() {
        const aimed = pointer && !last && kept.length > 1 ? getWord(pointer) : null;
        text.words.forEach((word) => word.element.classList.toggle("struck", word === aimed || struck.has(word)));
        art.style.cursor = pointer && getWord(pointer) ? "pointer" : "";
    }

    function strike(point) {
        const word = getWord(point);
        if (word && (struck.has(word) || struck.size < kept.length - 1)) { // One word always stays.
            struck.add(word);
        }
    }

    art.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !event.isPrimary) {
            return;
        }
        last = getPoint(event, art);
        if (event.pointerType !== "touch") {
            art.setPointerCapture(event.pointerId);
        }
        if (kept.length > 1) {
            strike(last);
        } else if (getWord(last)) {
            last = null;
            choose(text.words);
            return;
        }
        aim();
    });
    art.addEventListener("pointermove", (event) => {
        if (!event.isPrimary) {
            return;
        }
        const point = getPoint(event, art);
        pointer = event.pointerType === "touch" ? null : point;
        if (last) {
            // A fast pointer jumps, so everything on its way is checked.
            const steps = Math.ceil(getDistance(last, point) / 6);
            for (let i = 1; i <= steps; i++) {
                strike({ x: mix(last.x, point.x, i / steps), y: mix(last.y, point.y, i / steps) });
            }
            last = point;
        }
        aim();
    });
    art.addEventListener("pointerup", () => {
        const gone = struck;
        struck = new Set();
        last = null;
        if (gone.size > 0) {
            choose(kept.filter((word) => !gone.has(word)));
        }
    });
    art.addEventListener("pointercancel", () => { // A finger that scrolls on.
        struck = new Set();
        last = null;
        aim();
    });
    art.addEventListener("pointerleave", () => {
        pointer = null;
        aim();
    });
    onEscape(section, () => {
        struck = new Set();
        last = null;
        choose(text.words);
    });
    window.addEventListener("resize", fit);
    choose(text.words);
}

document.fonts.load('700 100px "Inter"').finally(() => {
    document.querySelectorAll(".limits").forEach(setupLimits);
    document.querySelectorAll(".constraints").forEach(setupConstraints);
});

})();
