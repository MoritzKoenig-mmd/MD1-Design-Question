// The page around the tools: the squashing title slides and the deformable headlines.

// --- Title slides ---
// Every slide is a normal section, one window tall. Its artwork is always squashed into the part of the
// section that is currently visible: leaving slides are pressed flat against the top edge of the window
// while the next one grows from the bottom edge, so together they always fill the window.

const slideSections = [...document.querySelectorAll(".slide")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function squashSlides() {
    const windowHeight = window.innerHeight;
    for (const section of slideSections) {
        const box = section.getBoundingClientRect();
        if (box.height === 0) {
            continue; // Not shown on phones.
        }
        const art = section.querySelector(".slide-art");
        const hiddenAbove = Math.min(Math.max(-box.top, 0), box.height);
        const hiddenBelow = Math.min(Math.max(box.bottom - windowHeight, 0), box.height);
        const visible = Math.max(box.height - hiddenAbove - hiddenBelow, 0);
        const isSquashed = !reducedMotion.matches;
        art.style.transform = isSquashed ? `translateY(${hiddenAbove}px) scaleY(${visible / box.height})` : "";

        // The line through the title always stays in the middle of the letters.
        const strike = section.querySelector(".strike");
        if (strike) {
            const middle = isSquashed ? hiddenAbove + visible / 2 : box.height / 2;
            // Its thickness stays the same until the letters get too flat for it.
            const thickness = Math.min(1, visible * 0.36 / strike.offsetHeight);
            strike.style.transform = `translateY(${middle}px) scaleY(${thickness}) translateY(-50%)`;
        }
    }
}

let isSquashScheduled = false;
function scheduleSquash() {
    // Scroll events can fire more often than the screen refreshes; once per frame is enough.
    if (isSquashScheduled) {
        return;
    }
    isSquashScheduled = true;
    requestAnimationFrame(() => {
        isSquashScheduled = false;
        squashSlides();
    });
}

window.addEventListener("scroll", scheduleSquash, { passive: true });
window.addEventListener("resize", scheduleSquash);
reducedMotion.addEventListener("change", scheduleSquash);
squashSlides();

// --- Sections that end on whole pixels ---
// The browser only comes to rest at whole pixels. The texts are as tall as their lines, for example 2032.9 pixels,
// and "TOOLS?" is 3.95 windows tall, so every section after them would start between two pixels: where the page
// stops, a sliver of the slide above would stay at the top of the window. Each section is made a little taller
// (--snap, less than a pixel, see style.css) until it ends on a whole pixel.

const pageSections = [...document.querySelector("main").children];

function snapSections() {
    for (const section of pageSections) {
        if (!section.offsetHeight) {
            continue; // Not shown on phones.
        }
        const snap = parseFloat(section.style.getPropertyValue("--snap")) || 0;
        const bottom = section.getBoundingClientRect().bottom + window.scrollY - snap; // Without the snap.
        const nextSnap = Math.ceil(bottom - 0.001) - bottom;
        if (Math.abs(nextSnap - snap) > 0.001) {
            section.style.setProperty("--snap", `${nextSnap.toFixed(4)}px`);
        }
    }
    scheduleSquash();
}

// Sections change their size with the window, when the font has loaded and when a headline is pulled.
let isSnapScheduled = false;
const sectionObserver = new ResizeObserver(() => {
    if (!isSnapScheduled) {
        isSnapScheduled = true;
        requestAnimationFrame(() => {
            isSnapScheduled = false;
            snapSections();
        });
    }
});
pageSections.forEach((section) => sectionObserver.observe(section));

// --- Typed titles and quotes ---
// Their words are typed into index.html. Here they are broken into lines, and every line is stretched until its
// letters fill the full width, like the drawn titles. The tools in quotetools.js break their quotes the same way.

const QUOTE_STRETCH = 2.8; // How much taller than normal the letters should be. Higher = fewer lines.
const QUOTE_GAP = 0.02; // Space between the lines, as a share of the height.
const quotePen = document.createElement("canvas").getContext("2d");

const quoteLines = new Map(); // Lines that have been measured already.
const quotePieces = new Map(); // The possible lines of a quote, as far as they have been needed.

function measureQuoteLine(text) {
    if (quoteLines.has(text)) {
        return quoteLines.get(text);
    }
    quotePen.font = '700 100px "Inter"'; // The same as in style.css.
    const size = quotePen.measureText(text);
    const shape = measureShape(text);
    const line = {
        text,
        left: size.actualBoundingBoxLeft,
        width: size.actualBoundingBoxLeft + size.actualBoundingBoxRight,
        // The line is only as tall as its letters after squashing.
        ascent: shape.isSquashed ? shape.ascent : size.actualBoundingBoxAscent,
        height: shape.isSquashed ? shape.ascent + shape.descent : size.actualBoundingBoxAscent + size.actualBoundingBoxDescent,
        baseline: 50 + (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2
    };
    // Where every letter stands is only worked out when the line is drawn: finding the line breaks of a long quote
    // tries thousands of lines, and measuring all their letters would take seconds.
    let letters;
    Object.defineProperty(line, "letters", {
        get: () => letters === undefined ? (letters = shape.isSquashed ? measureLetters(text) : null) : letters,
        enumerable: true
    });
    quoteLines.set(text, line);
    return line;
}

// Round letters (O, S, C, G, 8, ...) reach a little above and below the straight ones, so that they look as big.
// Stretched this tall, they would stick out, so they are squashed to the height of the straight letters, one by one,
// and round dots move up onto the baseline. For a single letter: how high and low it reaches afterwards, and how it is
// squashed, measured from the baseline: a point y below it moves to k * y + shift.
const quoteLetters = new Map(); // Letters that have been measured already.

function squashLetter(char) {
    if (!quoteLetters.has(char)) {
        quotePen.font = '700 100px "Inter"';
        const cap = quotePen.measureText("H").actualBoundingBoxAscent;
        const overshoot = 0.06 * cap; // Round letters stick out less than this.
        const size = quotePen.measureText(char);
        const ascent = size.actualBoundingBoxAscent;
        const descent = size.actualBoundingBoxDescent;
        let newAscent = ascent;
        let newDescent = descent;
        if (ascent >= 0.9 * cap && ascent + descent >= 0.6 * cap) { // Letters and digits.
            if (ascent > cap && ascent - cap <= overshoot) newAscent = cap;
            if (descent > 0 && descent <= overshoot) newDescent = 0;
        } else if (descent > 0 && descent <= overshoot) { // A dot: it moves up.
            newAscent = ascent - descent;
            newDescent = 0;
        }
        const k = (newAscent + newDescent) / (ascent + descent);
        quoteLetters.set(char, {
            width: size.width, k, shift: k * ascent - newAscent, ascent: newAscent, descent: newDescent,
            isSquashed: newAscent !== ascent || newDescent !== descent
        });
    }
    return quoteLetters.get(char);
}

// How high and low the letters of a line reach after squashing, and whether any of them is squashed at all.
function measureShape(text) {
    let ascent = -Infinity;
    let descent = -Infinity;
    let isSquashed = false;
    for (const char of text) {
        if (char !== " ") {
            const letter = squashLetter(char);
            ascent = Math.max(ascent, letter.ascent);
            descent = Math.max(descent, letter.descent);
            isSquashed ||= letter.isSquashed;
        }
    }
    return { ascent, descent, isSquashed };
}

// Every letter of a line that has round letters: where it starts (x, in the 100 pixel font) and how it is squashed.
function measureLetters(text) {
    quotePen.font = '700 100px "Inter"';
    const chars = [...text];
    const letters = [];
    chars.forEach((char, i) => {
        if (char === " ") {
            return;
        }
        const { width, k, shift, ascent, descent } = squashLetter(char);
        // The width of everything up to and with this letter, minus its own: also the space between two letters.
        const x = quotePen.measureText(chars.slice(0, i + 1).join("")).width - width;
        letters.push({ char, x, k, shift, ascent, descent });
    });
    return letters;
}

// Finds the line breaks that bring all letters closest to QUOTE_STRETCH.
const quoteBreaks = new Map(); // The best line breaks found already, for every quote and size.

function breakQuote(words, width, height) {
    const key = words.join(" ");
    const place = `${width}x${height} ${key}`;
    if (!quoteBreaks.has(place)) {
        if (quoteBreaks.size > 500) {
            quoteBreaks.clear(); // A window that is resized again and again asks for ever new sizes.
        }
        quoteBreaks.set(place, findQuoteBreaks(words, key, width, height));
    }
    return quoteBreaks.get(place);
}

function findQuoteBreaks(words, key, width, height) {
    // About this many lines will be needed. Far more are never better, and long quotes would take too long to try.
    const whole = measureQuoteLine(key);
    const expected = Math.sqrt(height * whole.width / (whole.height * width * QUOTE_STRETCH));
    const most = Math.min(words.length, Math.ceil(expected * 2) + 2);
    // A line with three times as many words as an average one would be squashed far too much, so longer lines are
    // never tried. pieces[from][i] is the line from word from with i + 1 words, measured when first needed.
    const longest = Math.ceil(3 * words.length / Math.max(expected, 1)) + 2;
    if (!quotePieces.has(key)) {
        quotePieces.set(key, words.map(() => []));
    }
    const pieces = quotePieces.get(key);
    pieces.forEach((own, from) => {
        for (let i = own.length; i < Math.min(longest, words.length - from); i++) {
            own.push(measureQuoteLine(words.slice(from, from + i + 1).join(" ")));
        }
    });
    let best = { cost: Infinity };
    for (let count = 1; count <= most; count++) {
        const lineHeight = height * (1 - QUOTE_GAP * (count - 1)) / count;
        // layouts[n] is the best way to set the first n words, at first in no line at all, then in one, in two...
        let layouts = [{ cost: 0, lines: [] }];
        for (let line = 0; line < count; line++) {
            const longer = [];
            layouts.forEach((layout, from) => pieces[from]?.forEach((piece, i) => {
                const stretch = (lineHeight / piece.height) / (width / piece.width);
                const cost = layout.cost + Math.log(stretch / QUOTE_STRETCH) ** 2 / count;
                const to = from + i + 1;
                if (cost < (longer[to]?.cost ?? Infinity)) {
                    longer[to] = { cost, lines: [...layout.lines, piece] };
                }
            }));
            layouts = longer;
        }
        if (layouts[words.length]?.cost < best.cost) {
            best = { ...layouts[words.length], lineHeight };
        }
    }
    return best;
}

// Where the letters stand in a line of a typed title, measured once in the page itself: the estimate from the
// canvas (line.baseline) is a few pixels off, which would cut off the tops of the letters at the edge of the slide.
let titleBaseline = null;
function getTitleBaseline(title) {
    if (titleBaseline === null) {
        const probe = document.createElement("span");
        probe.className = "title-line";
        probe.style.visibility = "hidden";
        probe.textContent = "H";
        const mark = document.createElement("i");
        mark.style.cssText = "display: inline-block; width: 0; height: 0; vertical-align: baseline;";
        probe.append(mark);
        title.append(probe);
        titleBaseline = mark.offsetTop;
        probe.remove();
    }
    return titleBaseline;
}

function fitTitle(title) {
    const words = (title.dataset.text ??= title.textContent.trim()).toUpperCase().split(/\s+/);
    const { paddingLeft, paddingTop } = getComputedStyle(title);
    const left = parseFloat(paddingLeft);
    const top = parseFloat(paddingTop);
    const width = title.offsetWidth - 2 * left;
    const height = title.offsetHeight - 2 * top;
    if (width <= 0 || height <= 0) {
        return;
    }
    const { lines, lineHeight } = breakQuote(words, width, height);
    const baseline = getTitleBaseline(title);
    title.setAttribute("aria-label", title.dataset.text); // The letters may be single pieces, see below.
    title.replaceChildren(...lines.map((line, i) => {
        const span = document.createElement("span");
        span.className = "title-line";
        span.setAttribute("aria-hidden", "true");
        if (line.letters) {
            // Every letter on its own, so that the round ones can be as tall as the straight ones.
            span.append(...line.letters.map(({ char, x, k, shift }) => {
                const letter = document.createElement("span");
                letter.className = "title-letter";
                letter.textContent = char;
                letter.style.left = `${x}px`;
                letter.style.transformOrigin = `0 ${baseline}px`;
                letter.style.transform = `matrix(1, 0, 0, ${k}, 0, ${shift})`;
                return letter;
            }));
        } else {
            span.textContent = i < lines.length - 1 ? `${line.text} ` : line.text;
        }
        const y = top + i * (lineHeight + height * QUOTE_GAP);
        span.style.transform = `translate(${left}px, ${y}px) scale(${width / line.width}, ${lineHeight / line.height})`
            + ` translate(${line.left}px, ${line.ascent - baseline}px)`;
        return span;
    }));
}

document.fonts.load('700 100px "Inter"').finally(() => {
    const titleObserver = new ResizeObserver((entries) => entries.forEach((entry) => fitTitle(entry.target)));
    document.querySelectorAll(".typed .slide-art").forEach((title) => titleObserver.observe(title));
});

// --- Lightbox ---
// Used by the magnifier (quotetools.js) and the globe on the slide with the shapes (sketch.js): what was clicked grows
// out of its place until it almost fills the window, or the space around a given center. A click anywhere, Esc or scrolling on closes it.

const LIGHTBOX = { size: 0.88, time: 380 }; // size: part of the window. time: milliseconds to open or close.

class Lightbox {
    isOpen = false;

    // getPlace returns where the content comes from and goes back to, as { x, y, width, height } in the window.
    // center is the middle of the open lightbox, as { x, y }. Without it, that is the middle of the window.
    open(content, label, getPlace, center) {
        if (this.isOpen) {
            return;
        }
        this.isOpen = true;
        this.isClosing = false;
        this.getPlace = getPlace;
        this.scrolled = window.scrollY;
        this.dialog ??= this.build();
        this.dialog.replaceChildren(content);
        this.dialog.ariaLabel = label;
        // The dialog sits in the middle of the space between these edges.
        const right = center ? document.documentElement.clientWidth - 2 * center.x : 0;
        const bottom = center ? window.innerHeight - 2 * center.y : 0;
        this.dialog.style.inset = `${Math.max(-bottom, 0)}px ${Math.max(right, 0)}px ${Math.max(bottom, 0)}px ${Math.max(-right, 0)}px`;
        this.dialog.showModal();
        this.fade("0", "1");
        this.dialog.animate([{ transform: this.getStart() }, { transform: "none" }], this.timing());
    }

    close(atOnce = false) {
        if (!this.isOpen || (this.isClosing && !atOnce)) {
            return;
        }
        if (atOnce) {
            this.dialog.close();
            return;
        }
        this.isClosing = true;
        const { transform } = getComputedStyle(this.dialog); // It may still be on its way.
        this.fade("1", "0");
        this.dialog.animate([{ transform }, { transform: this.getStart() }], this.timing()).onfinish = () => this.dialog.close();
    }

    timing() {
        return { duration: reducedMotion.matches ? 0 : LIGHTBOX.time, easing: "cubic-bezier(0.3, 0, 0.1, 1)", fill: "forwards" };
    }

    fade(from, to) {
        this.dialog.animate([{ opacity: from }, { opacity: to }], { ...this.timing(), pseudoElement: "::backdrop" });
    }

    // Puts the open lightbox exactly onto the place it comes from.
    getStart() {
        const { x, y, width, height } = this.getPlace();
        const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = this.dialog;
        return `translate(${x - offsetLeft}px, ${y - offsetTop}px) scale(${width / offsetWidth}, ${height / offsetHeight})`;
    }

    build() {
        const dialog = document.createElement("dialog");
        dialog.className = "lightbox";
        document.body.append(dialog);
        dialog.addEventListener("click", (event) => {
            if (!event.target.closest("a")) { // Links inside still work.
                this.close();
            }
        });
        dialog.addEventListener("cancel", (event) => { // Esc.
            event.preventDefault();
            this.close();
        });
        dialog.addEventListener("close", () => {
            dialog.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
            dialog.replaceChildren(); // Frees the memory.
            this.isOpen = false;
        });
        window.addEventListener("scroll", () => {
            if (this.isOpen && Math.abs(window.scrollY - this.scrolled) > window.innerHeight * 0.08) {
                this.close();
            }
        }, { passive: true });
        return dialog;
    }
}

// --- Deformable headlines ---
// Every headline sits in a selection box like an object in a design program. Pull a corner to resize it,
// or grab the letters themselves to stretch them and, near the left end, to lean them over.
//   wider / narrower  -> gaps between random words of the text below
//   taller / flatter  -> weight of the font
//   leaning sideways  -> slant of the font
// Double-click (or press Escape) to let it snap back.

const HEADLINE_SPACING = { min: -0.2, normal: 0, max: 4 }; // Added to the widest gap, in em.
const HEADLINE_GAP_SHARE = 0.4; // How many of the spaces between words take part.
const HEADLINE_WEIGHT = { min: 100, normal: 700, max: 900 };
const HEADLINE_SLANT = 10; // Degrees; the most the font can lean.
const HEADLINE_LEAN = 0.7; // Sideways shear of the headline at which the font leans fully.
const HEADLINE_MIN_WIDTH = 0.3;
const HEADLINE_HEIGHT = { min: 0.25, max: 3.5 };
const HEADLINE_LINE = 0.8; // Line height of the headline in em; the height of the undeformed block.

// width and height are factors; left and drop move the left and bottom edge, measured in line heights.
const HEADLINE_NORMAL = { width: 1, height: 1, lean: 0, left: 0, drop: 0 };
// Headlines come into view fully slanted, a bit taller and as wide as the text column allows...
const HEADLINE_START = { width: Infinity, height: 1.4, lean: HEADLINE_LEAN, left: 0, drop: 0 };
const HEADLINE_SETTLE_DELAY = 500; // ...and after this many milliseconds go back to normal...
const HEADLINE_SETTLE_DURATION = 900; // ...within this time.
const HEADLINE_MIN_DROP = -0.75;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// --- Marked text ---
// Text that gets marked with the mouse stays marked. Marking it again takes the mark off.
// The blue boxes behind marked text lie behind all lines, so no letter gets cut off.
// The browser reports boxes with the full height of the font; these trim them to the letters, in em.
const MARK_TRIM = { top: 0.16, bottom: 0, side: -0.05 };
const MARK_AGAIN = 0.8; // Share of the selected letters that must be marked already to take the mark off.

const keptMarks = new Map(); // The ranges of text that stay marked, for every statement.
const whiteText = window.Highlight ? new Highlight() : null; // Colors their letters, see ::highlight in style.css.
const whiteRanges = new Map(); // What is in there at the moment, for every statement.
if (whiteText) {
    CSS.highlights.set("kept", whiteText);
}

// The part of the current selection that lies inside the text of a statement (all of its paragraphs).
function getSelectedRange(statement) {
    const selection = document.getSelection();
    const paragraphs = [...statement.querySelectorAll("p")];
    if (selection.isCollapsed || !paragraphs.some((paragraph) => selection.containsNode(paragraph, true))) {
        return null;
    }
    const marked = document.createRange();
    marked.setStart(paragraphs[0], 0);
    marked.setEnd(paragraphs.at(-1), paragraphs.at(-1).childNodes.length);
    const range = selection.getRangeAt(0);
    if (range.compareBoundaryPoints(Range.START_TO_START, marked) > 0) {
        marked.setStart(range.startContainer, range.startOffset);
    }
    if (range.compareBoundaryPoints(Range.END_TO_END, marked) < 0) {
        marked.setEnd(range.endContainer, range.endOffset);
    }
    return marked.toString().trim() ? marked : null;
}

// The text that two ranges have in common.
function getOverlap(a, b) {
    if (a.compareBoundaryPoints(Range.START_TO_END, b) <= 0 || a.compareBoundaryPoints(Range.END_TO_START, b) >= 0) {
        return null;
    }
    const overlap = a.cloneRange();
    if (b.compareBoundaryPoints(Range.START_TO_START, a) > 0) {
        overlap.setStart(b.startContainer, b.startOffset);
    }
    if (b.compareBoundaryPoints(Range.END_TO_END, a) < 0) {
        overlap.setEnd(b.endContainer, b.endOffset);
    }
    return overlap;
}

const countLetters = (range) => range?.toString().replace(/\s/g, "").length ?? 0;

// Is this text marked already? It is hard to hit the same letters again, so most of them are enough.
function isMarkedAlready(parts) {
    let selected = 0;
    let marked = 0;
    for (const [statement, range] of parts) {
        selected += countLetters(range);
        for (const kept of range && keptMarks.get(statement) || []) {
            marked += countLetters(getOverlap(range, kept));
        }
    }
    return selected > 0 && marked / selected >= MARK_AGAIN;
}

// What is left of the marks of a statement without this range.
function getRemainingMarks(statement, range) {
    const remaining = [];
    for (const kept of keptMarks.get(statement) ?? []) {
        const overlap = range && getOverlap(kept, range);
        if (!overlap) {
            remaining.push(kept);
            continue;
        }
        const before = kept.cloneRange();
        before.setEnd(overlap.startContainer, overlap.startOffset);
        const after = kept.cloneRange();
        after.setStart(overlap.endContainer, overlap.endOffset);
        // Pieces of a single word at the ends were only missed by the mouse.
        const [left, middle, right] = [before, overlap, after].map(String);
        if (/\S\s+\S/.test(left) || /\S\s+$/.test(left) || /\S$/.test(left) && /^\s/.test(middle)) {
            remaining.push(before);
        }
        if (/\S\s+\S/.test(right) || /^\s+\S/.test(right) || /^\S/.test(right) && /\s$/.test(middle)) {
            remaining.push(after);
        }
    }
    return remaining;
}

function addMark(statement, range) {
    const others = [];
    for (const kept of keptMarks.get(statement) ?? []) {
        const isApart = range.compareBoundaryPoints(Range.START_TO_END, kept) < 0
            || range.compareBoundaryPoints(Range.END_TO_START, kept) > 0;
        if (isApart) {
            others.push(kept);
            continue;
        }
        // Marks that touch become one.
        if (kept.compareBoundaryPoints(Range.START_TO_START, range) < 0) {
            range.setStart(kept.startContainer, kept.startOffset);
        }
        if (kept.compareBoundaryPoints(Range.END_TO_END, range) > 0) {
            range.setEnd(kept.endContainer, kept.endOffset);
        }
    }
    return [...others, range];
}

// Marks the selected parts for good, or takes their marks off.
function keepMarks(parts) {
    if (!whiteText) {
        return; // Very old browsers cannot color the letters, there the marks disappear as usual.
    }
    const isErasing = isMarkedAlready(parts);
    for (const [statement, range] of parts) {
        if (range) {
            keptMarks.set(statement, isErasing ? getRemainingMarks(statement, range) : addMark(statement, range));
        }
    }
}

const getSelectedParts = () => statements.map((statement) => [statement, getSelectedRange(statement)]);

function drawMarks(statement) {
    const paragraph = statement.querySelector("p"); // All paragraphs have the same size of letters.
    let layer = statement.querySelector(".marks");
    if (!layer) {
        layer = document.createElement("div");
        layer.className = "marks";
        layer.setAttribute("aria-hidden", "true");
        statement.prepend(layer);
    }

    const selected = getSelectedRange(statement);
    const isErasing = selected !== null && isMarkedAlready(getSelectedParts());
    statement.classList.toggle("is-erasing", isErasing);
    const marks = isErasing ? getRemainingMarks(statement, selected) : [...keptMarks.get(statement) ?? []];

    // Only letters that have a box behind them are white.
    whiteRanges.get(statement)?.forEach((range) => whiteText?.delete(range));
    marks.forEach((range) => whiteText?.add(range));
    whiteRanges.set(statement, [...marks]);
    if (selected && !isErasing) {
        marks.push(selected); // Its letters are colored by the browser, see ::selection in style.css.
    }

    const lines = [];
    for (const range of marks) {
        // Join the boxes of the single words and gaps into one box per line.
        const own = [];
        for (const { left, right, top, bottom } of range?.getClientRects() ?? []) {
            if (right - left <= 0) {
                continue;
            }
            const line = own.find((other) => Math.abs(other.top - top) < (bottom - top) / 4);
            if (line) {
                line.left = Math.min(line.left, left);
                line.right = Math.max(line.right, right);
            } else {
                own.push({ left, right, top, bottom });
            }
        }
        lines.push(...own);
    }

    const origin = statement.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(paragraph).fontSize);
    layer.replaceChildren(...lines.map(({ left, right, top, bottom }) => {
        const box = document.createElement("i");
        box.style.left = `${left - origin.left + MARK_TRIM.side * em}px`;
        box.style.top = `${top - origin.top + MARK_TRIM.top * em}px`;
        box.style.width = `${right - left - 2 * MARK_TRIM.side * em}px`;
        box.style.height = `${bottom - top - (MARK_TRIM.top + MARK_TRIM.bottom) * em}px`;
        return box;
    }));
}

const statements = [...document.querySelectorAll(".statement")];
let touchParts = []; // Fingers change a selection with its handles, so it only counts once it gets closed.
let isTouch = false;

document.addEventListener("selectionchange", () => {
    if (isTouch) {
        if (document.getSelection().isCollapsed) {
            keepMarks(touchParts);
            touchParts = [];
        } else {
            touchParts = getSelectedParts();
        }
    }
    statements.forEach(drawMarks);
});
document.addEventListener("pointerdown", (event) => {
    isTouch = event.pointerType === "touch";
}, true);
document.addEventListener("pointerup", (event) => {
    const parts = getSelectedParts();
    if (event.pointerType === "touch" || parts.every(([, range]) => !range)) {
        return;
    }
    keepMarks(parts);
    if (whiteText) {
        document.getSelection().removeAllRanges(); // The mark takes over. Otherwise the next click would count again.
    }
    statements.forEach(drawMarks);
});

// --- The headlines themselves ---

class Headline {
    constructor(element) {
        this.element = element;
        this.letters = element.querySelector("span");
        this.statement = element.closest(".statement");
        element.tabIndex = 0;
        element.title = "Pull me out of shape";
        element.addEventListener("dblclick", () => this.settle(300));
        element.addEventListener("keydown", (event) => this.handleKey(event));
        this.letters.addEventListener("pointerdown", (event) => this.grabLetters(event));
        this.addSelectionBox();
        this.wrapGaps();
        this.shuffleGaps();
        this.isWaiting = !reducedMotion.matches; // Still in its starting shape, not settled yet.
        this.setShape(this.isWaiting ? HEADLINE_START : HEADLINE_NORMAL);
        if (this.isWaiting) {
            this.settleWhenSeen();
        }
    }

    settleWhenSeen() {
        // Wait until the text has been in view for a moment, no matter which part of it. The headline may be gone already.
        const inView = new Set(); // The paragraphs that are in view at the moment.
        this.observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    inView.add(entry.target);
                } else {
                    inView.delete(entry.target);
                }
            }
            clearTimeout(this.timer);
            if (inView.size > 0) {
                this.timer = setTimeout(() => this.settle(HEADLINE_SETTLE_DURATION), HEADLINE_SETTLE_DELAY);
            }
        }, { rootMargin: "0px 0px -15% 0px" });
        this.statement.querySelectorAll("p").forEach((paragraph) => this.observer.observe(paragraph));
    }

    getReadingGap() {
        // Below the headline, the text can move up when its gaps close. Further down, the line in the middle of the
        // window has to stay where it is. This is a gap in that line.
        if (this.element.getBoundingClientRect().bottom > 0) {
            return null;
        }
        const getDistance = (gap) => Math.abs(gap.getBoundingClientRect().top - window.innerHeight / 2);
        return this.gaps.map((gap) => ({ gap, distance: getDistance(gap) })).reduce((a, b) => (b.distance < a.distance ? b : a)).gap;
    }

    stopSettling() {
        this.observer?.disconnect();
        clearTimeout(this.timer);
        cancelAnimationFrame(this.animation);
        this.isSettling = false;
    }

    settle(duration) {
        // Glide from the current shape back to normal.
        this.stopSettling();
        this.isWaiting = false;
        this.isSettling = true;
        const from = this.shape;
        const start = performance.now();
        const readingGap = this.getReadingGap();
        const step = (now) => {
            const before = readingGap?.getBoundingClientRect().top;
            const t = reducedMotion.matches ? 1 : clamp((now - start) / duration, 0, 1);
            const ease = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
            const shape = {};
            for (const key of Object.keys(HEADLINE_NORMAL)) {
                shape[key] = from[key] + (HEADLINE_NORMAL[key] - from[key]) * ease;
            }
            this.setShape(shape);
            if (readingGap) {
                const moved = readingGap.getBoundingClientRect().top - before;
                if (Math.abs(moved) >= 1) {
                    window.scrollBy({ top: moved, behavior: "instant" });
                }
            }
            if (t < 1) {
                this.animation = requestAnimationFrame(step);
            } else {
                this.isSettling = false;
                this.shuffleGaps(); // All gaps are closed now, so new random words can be chosen unnoticed.
            }
        };
        this.animation = requestAnimationFrame(step);
    }

    refresh() {
        // Fit the shape again after the window or the font changed.
        this.setShape(this.isWaiting ? HEADLINE_START : this.shape);
    }

    wrapGaps() {
        // Put every space of the text into its own span, so each can have its own width. The text is changed where it
        // is, so that elements inside it (the examples, see quotetools.js) stay.
        const paragraphs = [...this.statement.querySelectorAll("p")];
        for (const paragraph of paragraphs) {
            const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
            const texts = [];
            while (walker.nextNode()) {
                texts.push(walker.currentNode);
            }
            let isAfterGap = true; // No gap at the very beginning, and never two in a row.
            texts.forEach((node, n) => {
                let text = node.data.replace(/\s+/g, " ");
                if (n === texts.length - 1) {
                    text = text.trimEnd();
                }
                const parts = [];
                text.split(" ").forEach((word, i) => {
                    if (i > 0 && !isAfterGap) {
                        const gap = document.createElement("span");
                        gap.className = "gap";
                        gap.textContent = " ";
                        parts.push(gap);
                        isAfterGap = true;
                    }
                    if (word) {
                        parts.push(word);
                        isAfterGap = false;
                    }
                });
                node.replaceWith(...parts);
            });
        }
        this.gaps = paragraphs.flatMap((paragraph) => [...paragraph.querySelectorAll(".gap")]);
    }

    shuffleGaps() {
        // Choose which gaps react to the headline, and how strongly (0 = not at all, 1 = fully).
        for (const gap of this.gaps) {
            const strength = Math.random() < HEADLINE_GAP_SHARE ? 0.15 + 0.85 * Math.random() : 0;
            gap.style.setProperty("--strength", strength.toFixed(2));
        }
    }

    addSelectionBox() {
        this.outline = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.classList.add("selection-outline");
        svg.setAttribute("aria-hidden", "true");
        svg.append(this.outline);
        this.element.append(svg);

        // Corners in drawing order around the outline.
        this.corners = [["left", "top"], ["right", "top"], ["right", "bottom"], ["left", "bottom"]].map(([x, y]) => {
            const handle = document.createElement("i");
            handle.className = `handle ${y}-${x}`;
            handle.addEventListener("pointerdown", (event) => this.grabCorner(event, x, y));
            this.element.append(handle);
            return { x, y, handle };
        });
    }

    get size() {
        return { width: this.letters.offsetWidth, height: this.letters.offsetHeight };
    }

    get maxWidth() {
        // Stretch at most to the right edge of the text column.
        return Math.max(1, this.element.clientWidth / this.size.width);
    }

    drag(event, getShape) {
        // Calls getShape with the distance pulled so far, until the pointer is released.
        if (event.button !== 0) {
            return;
        }
        event.preventDefault();
        const wasInterrupted = this.isWaiting || this.isSettling;
        this.stopSettling();
        const target = event.currentTarget;
        let hasMoved = false;
        const pull = (move) => {
            hasMoved = true;
            this.isWaiting = false;
            this.setShape(getShape(move.clientX - event.clientX, move.clientY - event.clientY));
        };
        const release = () => {
            this.element.classList.remove("grabbed");
            if (!hasMoved && wasInterrupted) {
                this.settle(HEADLINE_SETTLE_DURATION); // Only clicked: carry on going back to normal.
            }
            target.removeEventListener("pointermove", pull);
            target.removeEventListener("pointerup", release);
            target.removeEventListener("pointercancel", release);
        };
        target.setPointerCapture(event.pointerId);
        this.element.classList.add("grabbed");
        target.addEventListener("pointermove", pull);
        target.addEventListener("pointerup", release);
        target.addEventListener("pointercancel", release);
    }

    grabCorner(event, x, y) {
        // The opposite corner stays where it is, as in a design program.
        const start = this.shape;
        const size = this.size;
        const unit = size.height / size.width; // Turns line heights into headline widths.
        const right = start.left * unit + start.width;
        const top = start.drop - start.height;

        this.drag(event, (dx, dy) => {
            const shape = { ...start };
            if (x === "right") {
                shape.width = start.width + dx / size.width;
            } else {
                shape.width = clamp(start.width - dx / size.width, HEADLINE_MIN_WIDTH, right);
                shape.left = (right - shape.width) / unit;
            }
            if (y === "top") {
                shape.height = start.height - dy / size.height;
            } else {
                // The bottom edge takes the text below along with it.
                shape.height = clamp(start.height + dy / size.height, Math.max(HEADLINE_HEIGHT.min, HEADLINE_MIN_DROP - top), HEADLINE_HEIGHT.max);
                shape.drop = top + shape.height;
            }
            return shape;
        });
    }

    grabLetters(event) {
        const start = this.shape;
        const { width, height } = this.size;
        const box = this.element.getBoundingClientRect();

        // Where on the undeformed headline was it grabbed? 0–1 from the left and from the bottom.
        const fromBottom = (box.bottom + start.drop * height - event.clientY) / (height * start.height);
        const fromLeft = event.clientX - box.left - (start.left + start.lean * fromBottom) * height;
        const v = clamp(fromBottom, 0.35, 1);
        const u = clamp(fromLeft / (width * start.width), 0.05, 1);
        // Split a sideways pull so the grabbed spot follows the pointer: near the fixed
        // left edge it mostly leans the block, towards the right end it mostly stretches it.
        const leanShare = 0.1;
        const total = u * u + leanShare * v * v;

        this.drag(event, (dx, dy) => ({
            ...start,
            width: start.width + dx * u / total / width,
            height: start.height - dy / (v * height),
            lean: start.lean + dx * leanShare * v / total / height
        }));
    }

    handleKey(event) {
        const { width, height, lean } = this.shape;
        const steps = {
            ArrowRight: event.shiftKey ? { lean: lean + 0.1 } : { width: width + 0.05 },
            ArrowLeft: event.shiftKey ? { lean: lean - 0.1 } : { width: width - 0.05 },
            ArrowUp: { height: height + 0.15 },
            ArrowDown: { height: height - 0.15 }
        };
        if (event.key === "Escape") {
            this.settle(300);
        } else if (steps[event.key]) {
            event.preventDefault();
            this.stopSettling();
            this.isWaiting = false;
            this.setShape({ ...this.shape, ...steps[event.key] });
        }
    }

    setShape({ width, height, lean, left, drop }) {
        height = clamp(height, HEADLINE_HEIGHT.min, HEADLINE_HEIGHT.max);
        lean = clamp(lean, 0, HEADLINE_LEAN); // The font has no backward slant.
        // Leaning moves the top right corner outwards. It may only reach the right edge of the text column,
        // so it keeps the same margin to the window as the bottom left corner; the headline narrows to fit.
        const overhang = (left + lean) * this.size.height / this.size.width;
        width = clamp(width, HEADLINE_MIN_WIDTH, this.maxWidth - overhang);
        this.shape = { width, height, lean, left, drop };
        this.letters.style.transform =
            `translate(${left * HEADLINE_LINE}em, ${drop * HEADLINE_LINE}em) matrix(${width}, 0, ${-lean}, ${height}, 0, 0)`;
        this.element.style.setProperty("--drop", `${drop * HEADLINE_LINE}em`);
        this.placeSelectionBox();

        // Translate the shape into typography. A width and height of 1 give the plain text.
        const translate = (value, from, to) => value < 1
            ? to.min + (to.normal - to.min) * (value - from.min) / (1 - from.min)
            : to.normal + (to.max - to.normal) * (value - 1) / Math.max(from.max - 1, 0.001);
        const style = this.statement.style;
        style.setProperty("--spacing", `${translate(width, { min: HEADLINE_MIN_WIDTH, max: this.maxWidth }, HEADLINE_SPACING)}em`);
        style.setProperty("--weight", Math.round(translate(height, HEADLINE_HEIGHT, HEADLINE_WEIGHT)));
        style.setProperty("--slant", -lean / HEADLINE_LEAN * HEADLINE_SLANT);
        drawMarks(this.statement); // The words have moved, so the boxes behind marked ones move too.
    }

    placeSelectionBox() {
        // The box is drawn separately from the letters, so its line and handles are never stretched.
        const { width, height, lean, left, drop } = this.shape;
        const size = this.size;
        const points = this.corners.map(({ x, y, handle }) => {
            const px = left * size.height + (x === "right" ? width * size.width : 0) + (y === "top" ? lean * size.height : 0);
            const py = (1 + drop - (y === "top" ? height : 0)) * size.height;
            handle.style.translate = `${px}px ${py}px`;
            return `${px},${py}`;
        });
        this.outline.setAttribute("points", points.join(" "));
    }
}

const headlines = [...document.querySelectorAll(".headline")].map((element) => new Headline(element));
const refreshHeadlines = () => headlines.forEach((headline) => headline.refresh());
window.addEventListener("resize", refreshHeadlines);
// The headline's own width is only final once the font has loaded.
document.fonts.ready.then(refreshHeadlines);

// --- Eyes ---
// The pupils in "TOOLS?" look at the cursor, or on phones at the last touch. Until then, and when the
// mouse leaves the window, they rest where they were drawn.

const EYE_REACH = { x: 36, y: 190 }; // How far a pupil can move from the middle of its O, in units of the artwork.
const EYE_SPEED = 0.18; // Share of the remaining way per frame.
const eyeArt = document.querySelector(".slide-blue svg");
// Middle of each O and the place where its pupil was drawn.
const eyes = [...eyeArt.querySelectorAll(".pupil")].map((pupil, i) => {
    const box = pupil.getBBox();
    const rest = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    return { pupil, rest, middle: { x: [382.5, 656.3][i], y: 507.8 }, x: rest.x, y: rest.y };
});
let gaze = null; // Where to look, in window pixels.

// --- Heart ---
// While the cursor is between the S and the ?, the ? moves over and forms a heart with the top of the S.
const HEART_ZONE = { middle: 1216, enter: 75, leave: 110 }; // In units of the artwork, to both sides of the middle.
const HEART_SPEED = 0.14; // Share of the remaining way per frame.
const toolStory = { isOpen: false }; // See the next part: the definition covers the S and the ?.
const heart = { amount: 0, isOpen: false }; // 0 = letters, 1 = heart.
const heartParts = [...eyeArt.querySelectorAll(".heart-part")].map((path) => {
    const getNumbers = (text) => text.match(/-?[\d.]+/g).map(Number);
    const letter = path.getAttribute("d");
    return { path, letter, from: getNumbers(letter), to: getNumbers(path.dataset.heart) };
});

function shapeHeart(amount) {
    for (const { path, letter, from, to } of heartParts) {
        let i = 0;
        path.setAttribute("d", letter.replace(/-?[\d.]+/g, () => {
            const value = from[i] + (to[i] - from[i]) * amount;
            i++;
            return value.toFixed(2);
        }));
    }
}

let eyeFrame = null;

function moveEyes() {
    eyeFrame = null;
    const art = eyeArt.getBoundingClientRect();
    if (art.height < 1 || art.bottom <= 0 || art.top >= window.innerHeight) {
        return;
    }
    // The drawing area is cropped to the letters (see index.html), and the artwork is squashed while scrolling.
    const view = eyeArt.viewBox.baseVal;
    const scale = { x: art.width / view.width, y: art.height / view.height };
    let isMoving = false;
    for (const eye of eyes) {
        let goal = eye.rest;
        if (gaze) {
            const dx = gaze.x - (art.left + (eye.middle.x - view.x) * scale.x);
            const dy = gaze.y - (art.top + (eye.middle.y - view.y) * scale.y);
            const distance = Math.hypot(dx, dy);
            // Almost at the edge of the O once the cursor is outside of it.
            const strength = (1 - Math.exp(-distance / (70 * scale.x))) / Math.max(distance, 1);
            goal = { x: eye.middle.x + dx * strength * EYE_REACH.x, y: eye.middle.y + dy * strength * EYE_REACH.y };
        }
        const speed = reducedMotion.matches ? 1 : EYE_SPEED;
        eye.x += (goal.x - eye.x) * speed;
        eye.y += (goal.y - eye.y) * speed;
        eye.pupil.setAttribute("transform", `translate(${(eye.x - eye.rest.x).toFixed(2)} ${(eye.y - eye.rest.y).toFixed(2)})`);
        isMoving ||= Math.hypot(goal.x - eye.x, goal.y - eye.y) > 0.1;
    }

    const fromMiddle = !toolStory.isOpen && gaze && gaze.y >= art.top && gaze.y <= art.bottom
        ? Math.abs(view.x + (gaze.x - art.left) / scale.x - HEART_ZONE.middle)
        : Infinity;
    heart.isOpen = fromMiddle < (heart.isOpen ? HEART_ZONE.leave : HEART_ZONE.enter);
    const goal = heart.isOpen ? 1 : 0;
    if (heart.amount !== goal) {
        heart.amount += (goal - heart.amount) * (reducedMotion.matches ? 1 : HEART_SPEED);
        if (Math.abs(goal - heart.amount) < 0.002) {
            heart.amount = goal;
        }
        shapeHeart(heart.amount);
        isMoving ||= heart.amount !== goal;
    }

    if (isMoving) {
        wakeEyes();
    }
}

function wakeEyes() {
    eyeFrame ??= requestAnimationFrame(moveEyes);
}

function lookAt(event) {
    gaze = { x: event.clientX, y: event.clientY };
    wakeEyes();
}

window.addEventListener("pointermove", lookAt, { passive: true });
window.addEventListener("pointerdown", lookAt, { passive: true });
window.addEventListener("scroll", wakeEyes, { passive: true });
document.documentElement.addEventListener("mouseleave", () => {
    gaze = null;
    wakeEyes();
});

// --- The definition and the T as a slider ---
// "TOOLS?" stays in place while its section scrolls by. First it is alone, with its eyes and the heart to play
// with. Then the definition slides in from the right. Its framed terms can be clicked: each one shows its
// explanation and stays filled, and the slider in the T goes down by one position for every term opened so far.

const STORY_ALONE = 1.6; // Scrolling while only "TOOLS?" is there, to play with it. All lengths in window heights.
const STORY_SLIDE = 0.75; // Scrolling until the definition has arrived.
const STORY_END = 0.6; // Scrolling while the definition stays, before the next section comes.
const MARKER_SPEED = 90; // Letters per second.

function setupToolStory() {
    const section = document.querySelector(".tool-story");
    const slide = section.querySelector(".slide");
    const slider = section.querySelector(".tool-slider");
    const definition = section.querySelector(".definition");
    const terms = [...section.querySelectorAll(".definition mark")];
    const explanations = [...section.querySelectorAll(".explanations p")];
    const opened = new Set(); // The terms that have been clicked.
    const length = 1 + STORY_ALONE + STORY_SLIDE + STORY_END;
    section.style.height = `calc(${length * 100}vh + var(--snap))`;
    section.style.height = `calc(${length * 100}svh + var(--snap))`; // Ignored by browsers that do not know it.
    slider.setAttribute("aria-valuemin", 0);
    slider.setAttribute("aria-valuemax", terms.length);
    slider.setAttribute("aria-valuenow", 0);
    let frame = null;

    function update() {
        frame = null;
        const scrolled = -section.getBoundingClientRect().top / slide.offsetHeight;
        const slid = clamp((scrolled - STORY_ALONE) / STORY_SLIDE, 0, 1);
        const open = reducedMotion.matches ? Math.round(slid) : slid * slid * (3 - 2 * slid);
        section.style.setProperty("--open", open.toFixed(4));
        definition.style.visibility = slider.style.visibility = open > 0 ? "" : "hidden";
        if (toolStory.isOpen !== open > 0) {
            toolStory.isOpen = open > 0;
            wakeEyes(); // The heart closes, or may form again.
        }
    }

    function schedule() {
        frame ??= requestAnimationFrame(update);
    }

    function openTerm(index) {
        // A term that was opened before shows its explanation again, but the slider stays where it is.
        opened.add(index);
        terms[index].classList.add("opened");
        explanations.forEach((text, i) => text.classList.toggle("current", i === index));
        section.classList.add("has-term");
        section.style.setProperty("--value", (opened.size / terms.length).toFixed(4));
        slider.setAttribute("aria-valuenow", opened.size);
    }

    terms.forEach((term, i) => {
        term.style.setProperty("--time", `${clamp(term.textContent.length / MARKER_SPEED, 0.16, 0.4)}s`);
        term.addEventListener("click", () => openTerm(i));
        term.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openTerm(i);
            }
        });
    });

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reducedMotion.addEventListener("change", schedule);
    update();
    balanceDefinition(section.querySelector(".definition-text"));
}

// The definition takes as many lines as the full width needs, but its lines are made more equally long:
// the text gets the smallest width that still fits in the same number of lines. This avoids a short line
// with only a word or two. It stays at least 95% as wide as it can be, so it still reaches about as far
// as the explanation box below. (The browser's own text-wrap: balance only works for up to six lines.)
const DEFINITION_NARROWEST = 0.95;

function balanceDefinition(text) {
    function balance() {
        text.style.maxWidth = "";
        const height = text.offsetHeight;
        let fits = text.getBoundingClientRect().width;
        let tooNarrow = fits * DEFINITION_NARROWEST;
        text.style.maxWidth = `${tooNarrow}px`;
        if (text.offsetHeight === height) fits = tooNarrow; // Fits even at the narrowest width.
        while (fits - tooNarrow > 1) {
            const width = (fits + tooNarrow) / 2;
            text.style.maxWidth = `${width}px`;
            if (text.offsetHeight > height) tooNarrow = width;
            else fits = width;
        }
        text.style.maxWidth = `${Math.ceil(fits)}px`;
    }

    window.addEventListener("resize", balance);
    document.fonts.ready.then(balance);
    balance();
}

setupToolStory();

// --- The shapes ---
// The diamond and the triangle choose what fills the slide. One of them is selected: only that one has an inner shape,
// and its middle and corners each stand for one panel. In between, the panels share the height, squashed like the
// slides while scrolling. When the inner shape is let go, it glides to the closest of these places. Clicking the other
// shape selects it, and its panels push the ones of the first shape away.

const SHAPE_SPEED = 0.2; // Share of the remaining way per frame.

const getDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const getClosest = (point, points) => points.reduce((best, other) => getDistance(point, other) < getDistance(point, best) ? other : best);

// How much of each corner of a triangle is in a point: 1 = it is there, 0 = it is on the opposite side, below 0 = outside.
function getShares(point, [a, b, c]) {
    const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    const shareA = ((b.y - c.y) * (point.x - c.x) + (c.x - b.x) * (point.y - c.y)) / area;
    const shareB = ((c.y - a.y) * (point.x - c.x) + (a.x - c.x) * (point.y - c.y)) / area;
    return [shareA, shareB, 1 - shareA - shareB];
}

function getClosestOnLine(point, [a, b]) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    return { x: a.x + dx * t, y: a.y + dy * t };
}

// While a shape is held, the page does not scroll, whatever tries to: a wheel, a trackpad or the browser itself.
let heldScroll = null; // Where the page was when the shape was grabbed.
function holdScroll(isHeld) {
    heldScroll = isHeld ? window.scrollY : null;
}
window.addEventListener("wheel", (event) => {
    if (heldScroll !== null) {
        event.preventDefault();
    }
}, { passive: false });
window.addEventListener("scroll", () => {
    if (heldScroll !== null && window.scrollY !== heldScroll) {
        window.scrollTo({ top: heldScroll, behavior: "instant" });
    }
});

class Shape {
    constructor(element, panels, onChange) {
        this.element = element;
        this.panels = panels;
        this.onChange = onChange; // Called with this shape whenever it is used.
        this.places = panels.map((panel) => {
            const [x, y] = panel.dataset.place.split(" ").map(Number);
            return { x, y };
        });
        const [middle, ...corners] = this.places;
        // The middle and each side form a triangle. Together they are the area in which the inner shape can be.
        this.parts = corners.map((corner, i) => [middle, corner, corners[(i + 1) % corners.length]]);
        this.edges = this.parts.map(([, a, b]) => [a, b]);
        this.position = { ...middle }; // Where the inner shape is...
        this.goal = middle; // ...and where it is going.
        this.amount = 0; // 1 = its panels fill the slide, 0 = they are not there.

        element.setAttribute("aria-valuemin", 0);
        element.setAttribute("aria-valuemax", panels.length - 1);
        this.describe();
        element.addEventListener("pointerdown", (event) => {
            if (event.button === 0) {
                event.preventDefault(); // No text gets selected, which would scroll the page at the edge of the window...
                element.focus({ preventScroll: true }); // ...but the shape still gets the focus for the arrow keys.
                element.classList.add("clicked"); // A shape that got the focus by mouse or touch shows no frame.
                element.setPointerCapture(event.pointerId);
                element.classList.add("grabbed");
                holdScroll(true);
                this.follow(event);
            }
        });
        element.addEventListener("pointermove", (event) => {
            if (element.classList.contains("grabbed")) {
                this.follow(event);
            }
        });
        for (const type of ["pointerup", "pointercancel"]) {
            element.addEventListener(type, () => this.release());
        }
        element.addEventListener("blur", () => element.classList.remove("clicked"));
        element.addEventListener("keydown", (event) => this.handleKey(event));
    }

    get isSelected() {
        return this.element.classList.contains("selected");
    }

    getPart(point) {
        // The triangle that contains this point, or is closest to it.
        const parts = this.parts.map((corners) => ({ corners, shares: getShares(point, corners) }));
        return parts.reduce((best, other) => Math.min(...other.shares) > Math.min(...best.shares) ? other : best);
    }

    getHeights() {
        // The share of every panel. Only the ones around the inner shape are visible.
        const heights = this.panels.map(() => 0);
        const { corners, shares } = this.getPart(this.position);
        corners.forEach((place, i) => {
            heights[this.places.indexOf(place)] = clamp(shares[i], 0, 1) * this.amount;
        });
        return heights;
    }

    follow(event) {
        const box = this.element.getBoundingClientRect(); // Also right while the slide is squashed.
        const style = getComputedStyle(this.element);
        const point = {
            x: ((event.clientX - box.left) / box.width - 0.5) * style.getPropertyValue("--w"),
            y: ((event.clientY - box.top) / box.height - 0.5) * style.getPropertyValue("--h")
        };
        const isInside = this.getPart(point).shares.every((share) => share >= 0);
        this.goTo(isInside ? point : getClosest(point, this.edges.map((edge) => getClosestOnLine(point, edge))));
    }

    release() {
        holdScroll(false);
        if (this.element.classList.contains("grabbed")) {
            this.element.classList.remove("grabbed");
            this.goTo(getClosest(this.goal, this.places));
        }
    }

    handleKey(event) {
        // The arrow keys go to the corner in their direction, or back to the middle. On the other shape, they select it.
        const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
        if (!way && event.key !== "Enter" && event.key !== " ") {
            return;
        }
        event.preventDefault();
        const from = getClosest(this.goal, this.places);
        const reachable = way && this.isSelected
            ? this.places.filter((place) => (place.x - from.x) * way[0] + (place.y - from.y) * way[1] > 10)
            : [];
        this.goTo(reachable.length > 0 ? getClosest(from, reachable) : from);
    }

    goTo(place) {
        this.goal = place;
        if (!this.isSelected && this.amount === 0) {
            Object.assign(this.position, place); // The inner shape appears where it is needed.
        }
        this.describe();
        this.onChange(this);
    }

    describe() {
        const index = this.places.indexOf(getClosest(this.goal, this.places));
        this.element.setAttribute("aria-valuenow", index);
        this.element.setAttribute("aria-valuetext", this.panels[index].dataset.name);
    }

    move() {
        // One step closer to the goals. Returns whether there is still some way to go.
        const speed = reducedMotion.matches ? 1 : SHAPE_SPEED;
        this.position.x += (this.goal.x - this.position.x) * speed;
        this.position.y += (this.goal.y - this.position.y) * speed;
        if (getDistance(this.position, this.goal) < 0.05) {
            Object.assign(this.position, this.goal);
        }
        const amount = this.isSelected ? 1 : 0;
        this.amount += (amount - this.amount) * speed;
        if (Math.abs(amount - this.amount) < 0.001) {
            this.amount = amount;
        }
        return getDistance(this.position, this.goal) > 0 || this.amount !== amount;
    }
}

function setupShapes(slide) {
    let frame = null;
    const allPanels = [...slide.querySelectorAll(".panel")];
    const shapes = [...slide.querySelectorAll(".shape")].map((element) =>
        new Shape(element, allPanels.filter((panel) => panel.dataset.shape === element.id), select));

    function select(shape) {
        shapes.forEach((other) => other.element.classList.toggle("selected", other === shape));
        frame ??= requestAnimationFrame(move);
    }

    function move() {
        const isMoving = shapes.map((shape) => shape.move()).includes(true);
        frame = isMoving ? requestAnimationFrame(move) : null;
        draw();
    }

    function draw() {
        let top = 0;
        for (const shape of shapes) {
            shape.element.style.setProperty("--x", shape.position.x.toFixed(3));
            shape.element.style.setProperty("--y", shape.position.y.toFixed(3));
            // From top to bottom, in the order of their places in the shape.
            const heights = shape.getHeights();
            const stack = heights.map((_, i) => i).sort((a, b) => shape.places[a].y - shape.places[b].y);
            for (const i of stack) {
                const { style } = shape.panels[i];
                style.display = heights[i] > 0.001 ? "block" : "none";
                style.transform = `translateY(${top * 100}%) scaleY(${heights[i]})`;
                top += heights[i];
            }
        }
    }

    shapes.find((shape) => shape.isSelected).amount = 1;
    draw();
}

document.querySelectorAll(".shapes").forEach(setupShapes);

// --- The long quote ---
// Its texts stand next to each other. The slider moves them, and it glides to the closest text when it is let go.
// A swipe goes to the next or the last text: with a finger, with the mouse or with two fingers on a trackpad.

const LONG_QUOTE = { height: 0.72, upright: 0.66, time: 90, swipe: 40, push: 0.2, quiet: 140 };
// height: the most of the window that a text can take, upright: the same in upright windows.
// time: how slowly the texts follow the slider, in milliseconds.
// swipe: pixels after which a swipe counts, push: share of the way after which a swipe on a trackpad goes on by itself.
// quiet: milliseconds without movement after which a swipe on a trackpad is over.

function setupLongQuote(slide) {
    const strip = slide.querySelector(".quote-strip");
    const texts = [...strip.querySelectorAll("p")];
    const slider = slide.querySelector("input");
    let goal = 0; // 0 = the first text, 1 = the second one...
    let position = 0; // Where the texts are...
    let handle = 0; // ...and where the slider is.
    let isHeld = false;
    let last = null;

    function move(now) {
        const share = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(now - last, 50) / LONG_QUOTE.time);
        last = now;
        position += (goal - position) * share;
        handle = isHeld ? goal : handle + (goal - handle) * share;
        const isMoving = Math.max(Math.abs(goal - position), Math.abs(goal - handle)) > 0.0005;
        if (!isMoving) {
            position = handle = goal;
            last = null;
        }
        if (!isHeld) {
            slider.value = handle;
        }
        place();
        if (isMoving) {
            requestAnimationFrame(move);
        }
    }

    function goTo(place) {
        goal = clamp(place, 0, texts.length - 1);
        slider.setAttribute("aria-valuetext", `${Math.round(goal) + 1} of ${texts.length}`);
        if (last === null) {
            last = performance.now();
            requestAnimationFrame(move);
        }
    }

    function getStep() {
        return texts[1].getBoundingClientRect().left - texts[0].getBoundingClientRect().left;
    }

    function place() {
        strip.style.transform = `translateX(${(-position * getStep()).toFixed(2)}px)`;
        // The quotation marks disappear on the way to the last text, the source.
        slide.style.setProperty("--marks", clamp((texts.length - 1.2 - position) / 0.5, 0, 1).toFixed(3));
    }

    // The text at which a swipe ends. It never goes further than one text.
    function getSwiped(start, pixels) {
        return Math.abs(pixels) < LONG_QUOTE.swipe ? start : start + Math.sign(pixels);
    }

    // The largest font size at which the longest text still fits.
    function fit() {
        const isUpright = window.innerHeight > window.innerWidth;
        const height = slide.offsetHeight * (isUpright ? LONG_QUOTE.upright : LONG_QUOTE.height);
        const isTooLarge = () => texts.some((text) => text.offsetHeight > height + 1 || text.scrollWidth > text.clientWidth + 1);
        let size = 46.86 * Math.sqrt(strip.offsetWidth * height / (945 * 737)); // As in the design, for the same shape of window.
        do {
            strip.style.setProperty("--size", `${size.toFixed(2)}px`);
            size *= 0.98;
        } while (isTooLarge() && size > 8);
        place();
    }

    slider.max = texts.length - 1;
    slider.addEventListener("input", () => {
        isHeld = true;
        handle = slider.valueAsNumber;
        goTo(handle);
    });
    slider.addEventListener("change", () => {
        isHeld = false;
        goTo(Math.round(slider.valueAsNumber));
    });
    slider.addEventListener("pointerup", () => slider.blur()); // The arrow keys scroll the page again.
    slider.addEventListener("keydown", (event) => {
        const places = { ArrowLeft: Math.round(goal) - 1, ArrowRight: Math.round(goal) + 1, Home: 0, End: texts.length - 1 };
        if (event.key in places) {
            event.preventDefault();
            goTo(places[event.key]);
        }
    });

    // The source is a link. When it gets the focus with the Tab key, the browser scrolls the window to it by itself:
    // that is undone, and the texts move there instead.
    const quoteWindow = slide.querySelector(".quote-window");
    quoteWindow.addEventListener("scroll", () => quoteWindow.scrollLeft = 0);
    slide.querySelector(".quote-source a")?.addEventListener("focus", () => goTo(texts.length - 1));

    // Swiping with a finger or the mouse: the texts stick to it.
    let drag = null;
    slide.addEventListener("pointerdown", (event) => {
        if (event.target !== slider && event.isPrimary && event.button === 0) {
            drag = { x: event.clientX, y: event.clientY, start: Math.round(goal), from: 0, isSwiping: false };
        }
    });
    slide.addEventListener("pointermove", (event) => {
        if (!drag) {
            return;
        }
        const pixels = drag.x - event.clientX;
        if (!drag.isSwiping) {
            const down = Math.abs(event.clientY - drag.y);
            if (Math.max(Math.abs(pixels), down) < 6) {
                return;
            }
            if (down > Math.abs(pixels)) {
                drag = null; // This is scrolling.
                return;
            }
            drag.isSwiping = true;
            drag.from = position - pixels / getStep();
            slide.setPointerCapture(event.pointerId);
            slide.classList.add("is-swiping");
        }
        const way = clamp(drag.from + pixels / getStep(), drag.start - 1, drag.start + 1);
        position = clamp(way, 0, texts.length - 1);
        goTo(way);
    });
    for (const type of ["pointerup", "pointercancel"]) {
        slide.addEventListener(type, (event) => {
            if (drag?.isSwiping) {
                goTo(type === "pointerup" ? getSwiped(drag.start, drag.x - event.clientX) : drag.start);
                slide.classList.remove("is-swiping");
            }
            drag = null;
        });
    }

    // Swiping on a trackpad. It keeps sending movements after the fingers are gone, they must not go on to another text.
    let push = null;
    slide.addEventListener("wheel", (event) => {
        const unit = event.deltaMode === 1 ? 30 : 1; // Some browsers count in lines.
        const pixels = event.deltaX * unit;
        if (event.ctrlKey || Math.abs(pixels) <= Math.abs(event.deltaY * unit)) {
            return; // Zooming or scrolling the page.
        }
        event.preventDefault(); // Otherwise the browser goes back to the last page.
        const size = Math.abs(pixels);
        // The movements only get smaller at the end of a swipe. When they grow again, it is a new one.
        if (!push || (push.isDone && (size > push.size * 1.6 + 6 || Math.sign(pixels) !== push.side))) {
            push = { start: Math.round(goal), sum: 0, size, side: Math.sign(pixels), isDone: false, timer: push?.timer };
        }
        push.size = push.isDone ? push.size * 0.7 + size * 0.3 : size;
        clearTimeout(push.timer);
        push.timer = setTimeout(() => {
            if (!push.isDone) {
                goTo(getSwiped(push.start, push.sum));
            }
            push = null;
        }, LONG_QUOTE.quiet);
        if (push.isDone) {
            return;
        }
        push.sum += pixels;
        push.isDone = Math.abs(push.sum) > getStep() * LONG_QUOTE.push;
        goTo(push.isDone ? getSwiped(push.start, push.sum) : push.start + push.sum / getStep());
    }, { passive: false });

    window.addEventListener("resize", fit);
    document.fonts.ready.then(fit);
    fit();
}

document.querySelectorAll(".long-quote").forEach(setupLongQuote);

// --- The principles ---
// They fill the slide together. Where the pointer is, they are pulled apart, and the others are squished flat.

const PRINCIPLES = { pull: 12, time: 110 };
// pull: how much taller they get at the pointer, time: how slowly they follow it, in milliseconds.

function setupPrinciples(slide) {
    const art = slide.querySelector(".slide-art");
    const rows = [...art.children];
    const lines = rows.map((row) => Number(getComputedStyle(row).getPropertyValue("--lines")) || 1);
    const total = lines.reduce((sum, count) => sum + count, 0);
    let place = 0.5; // The pointer, from 0 = top to 1 = bottom...
    let goal = 0.5; // ...and where it should be.
    let pull = 0;
    let pullGoal = 0;
    let last = null;

    // Moves an edge away from the pointer. The top, the bottom and the pointer itself stay where they are,
    // so the principle under the pointer is always the one that grows.
    function moveEdge(edge) {
        const side = edge < place ? -place : 1 - place;
        if (side === 0) {
            return edge;
        }
        const share = (edge - place) / side;
        return place + side * (pull + 1) * share / (pull * share + 1);
    }

    function move(now) {
        const share = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(now - last, 50) / PRINCIPLES.time);
        last = now;
        place += (goal - place) * share;
        pull += (pullGoal - pull) * share;
        const isMoving = Math.abs(goal - place) > 0.0005 || Math.abs(pullGoal - pull) > 0.005;
        if (!isMoving) {
            place = goal;
            pull = pullGoal;
            last = null;
        }
        let count = 0;
        let top = 0;
        rows.forEach((row, index) => {
            count += lines[index];
            const bottom = moveEdge(count / total);
            row.style.flexGrow = ((bottom - top) * 100).toFixed(3);
            top = bottom;
        });
        if (isMoving) {
            requestAnimationFrame(move);
        }
    }

    function start() {
        if (last === null) {
            last = performance.now();
            requestAnimationFrame(move);
        }
    }

    function follow(event) {
        const box = art.getBoundingClientRect();
        goal = clamp((event.clientY - box.top) / box.height, 0, 1);
        if (pull < 0.05) {
            place = goal; // Opens right at the pointer.
        }
        pullGoal = PRINCIPLES.pull;
        start();
    }

    function close() {
        pullGoal = 0;
        start();
    }

    // The slide is a link to the principles. A finger has no pointer that moves over them first,
    // so its first tap on a principle only lets it grow, and the next tap on the same one opens the link.
    const getRow = (event) => rows.find((row) => event.clientY < row.getBoundingClientRect().bottom) ?? rows.at(-1);
    const getLargest = () => rows.reduce((large, row) => row.offsetHeight > large.offsetHeight ? row : large);
    let isOnlyGrowing = false;
    slide.addEventListener("pointerdown", (event) => {
        isOnlyGrowing = event.pointerType === "touch" && (pull < PRINCIPLES.pull / 2 || getRow(event) !== getLargest());
    });
    slide.addEventListener("click", (event) => {
        if (isOnlyGrowing) {
            event.preventDefault();
        }
    });

    slide.addEventListener("pointermove", follow);
    slide.addEventListener("pointerdown", follow);
    slide.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") { // A finger always leaves, so it stays open until the next tap.
            close();
        }
    });
    window.addEventListener("pointerdown", (event) => {
        if (!slide.contains(event.target)) {
            close();
        }
    });
}

document.querySelectorAll(".principles").forEach(setupPrinciples);

squashSlides(); // The page has become longer.
