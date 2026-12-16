// Quotes that are handled with a tool: brush, stamp, grid, magnifier, bitmap, tape, box and
// colors.
// Every tool has its own slide with a canvas in index.html (data-tool). The quotes are typed at the end of index.html.

(() => {

const QUOTES = [...document.querySelectorAll("#quotes blockquote")].map((quote) => ({
    text: quote.querySelector("p").textContent.trim(),
    name: quote.querySelector("cite")?.textContent.trim() ?? ""
}));
const BLUE = "#0000ff";
const COLORS = [["#fff", "#000"], ["#e50000", "#fff"], [BLUE, "#fff"]]; // Paper and letters, one pair per quote.

// The canvas that is being used at the moment; see use() at the end. All have the size of the window.
let canvas, pen, pointer;
let W = 0, H = 0, ratio = 1;

const quoteOf = (i) => QUOTES[i % QUOTES.length];
const paperOf = (i) => COLORS[i % COLORS.length][0];
const inkOf = (i) => COLORS[i % COLORS.length][1];
// The line breaks come from page.js, like those of the typed titles.
const linesOf = (i, width, height, text) => breakQuote((text || quoteOf(i).text).toUpperCase().split(/\s+/), width, height).lines;

function drawLine(c, line, x, y, width, height) {
    c.save();
    c.translate(x, y);
    c.scale(width / line.width, height / line.height);
    c.font = '700 100px "Inter"';
    if (line.letters) { // The round letters squashed to the height of the straight ones, see page.js.
        for (const { char, x, k, shift } of line.letters) {
            c.save();
            c.translate(line.left + x, line.ascent);
            c.transform(1, 0, 0, k, 0, shift);
            c.fillText(char, 0, 0);
            c.restore();
        }
    } else {
        c.fillText(line.text, line.left, line.ascent);
    }
    c.restore();
}

const margin = () => clamp(W * 14 / 1440, 8, 24);
const nameSize = () => clamp(W * 48 / 1440, 22, 64);
// Like the stretched titles: 5 pixels of the 1440 design at the sides, 2.5 above and below.
const TITLE_PAD = () => ({ pad: W * 5 / 1440, padY: W * 2.5 / 1440 });

// Quote i in a box. With text, something else is written there instead, without a name below. With quote
// ({ text, name }), a quote from somewhere else is written there, with its name.
// padY is the space above and below, if it differs from pad.
function drawQuote(c, i, x, y, w, h, { paper = paperOf(i), ink = inkOf(i), pad = margin(), padY = pad, name = nameSize(), text = "", quote = null } = {}) {
    if (paper) {
        c.fillStyle = paper;
        c.fillRect(x, y, w, h);
    }
    const width = w - 2 * pad;
    const height = text ? h - 2 * padY : h - 2.6 * pad - name;
    if (width < 4 || height < 4) return;
    c.fillStyle = ink;
    const lines = linesOf(i, width, height, quote?.text ?? text);
    const gap = Math.min(height * 0.02, 18);
    const lineHeight = (height - gap * (lines.length - 1)) / lines.length;
    lines.forEach((line, n) => {
        drawLine(c, line, x + pad, y + padY + n * (lineHeight + gap), width, lineHeight);
    });
    if (text) return;
    c.font = `700 ${name}px "Inter"`;
    c.textBaseline = "alphabetic";
    // A long name is narrowed to the width of the box.
    c.fillText(quote?.name ?? quoteOf(i).name, x + pad, y + h - pad - name * 0.1, width);
}

// A blue frame around the cursor, with a white edge so that it can also be seen on blue. A slide can choose another
// color for the frame in data-outline.
function drawOutline(x, y, w, h, frame = BLUE) {
    for (const [color, width] of [["#fff", 6], [frame, 2]]) {
        pen.strokeStyle = color;
        pen.lineWidth = width;
        pen.strokeRect(x, y, w, h);
    }
}

// A quote that fills the window, drawn once and then reused as a picture.
function makeLayer(i, colors) {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const c = layer.getContext("2d");
    c.scale(ratio, ratio);
    drawQuote(c, i, 0, 0, W, H, colors);
    return layer;
}

// --- Pages: a slide can have its own contents in index.html (.pages) instead of the quotes ---
// Where the text of a page is in the 1440 x 1024 design: below its title, which fills the upper half.
// Its letters start and end 5 pixels from the sides, like the stretched titles.
const PAGE_TEXT = { x: 5, y: 566, width: 1430, bottom: 5, size: 78.3, line: 1.21, spacing: -0.023 };

function readPages(section) {
    const pages = [...section.querySelectorAll(".pages article")].map((page) => ({
        paper: page.dataset.paper,
        ink: page.dataset.ink,
        title: page.querySelector("img"),
        place: page.querySelector("img").dataset.title.split(" ").map(Number),
        text: page.querySelector("p")?.textContent.trim().toUpperCase() ?? ""
    }));
    return pages.length ? pages : null;
}

// A page that fills the window, as a picture like makeLayer().
function makePage({ paper, ink, title, place: [x, y, w, h], text }) {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const c = layer.getContext("2d");
    c.scale(ratio, ratio);
    c.fillStyle = paper;
    c.fillRect(0, 0, W, H);
    const across = W / 1440, down = H / 1024;
    if (title.complete && title.naturalWidth) { // Otherwise use() starts again when it has arrived.
        c.drawImage(title, x * across, y * down, w * across, h * down);
    }
    // The text keeps its proportions. In upright windows it is larger than in the scaled design.
    // If it would reach below the bottom margin, it gets a little smaller until it fits.
    let size = PAGE_TEXT.size * (H > W ? Math.min(W / 800, H / 1500) : Math.min(across, down));
    let lines = breakPageText(c, text, size, PAGE_TEXT.width * across);
    const room = (1024 - PAGE_TEXT.y - PAGE_TEXT.bottom) * down;
    while (lines.length * PAGE_TEXT.line * size > room && size > 8) {
        size *= 0.97;
        lines = breakPageText(c, text, size, PAGE_TEXT.width * across);
    }
    c.fillStyle = ink;
    lines.forEach((line, n) => {
        // Measured from the edge of the first letter, not from the edge of its space.
        const left = c.measureText(line).actualBoundingBoxLeft;
        c.fillText(line, PAGE_TEXT.x * across + left, PAGE_TEXT.y * down + (n * PAGE_TEXT.line + 0.969) * size);
    });
    return layer;
}

// Breaks the text of a page into lines that are at most as wide as width, measured over their letters.
function breakPageText(c, text, size, width) {
    c.font = `700 ${size}px "Inter"`;
    c.letterSpacing = `${PAGE_TEXT.spacing * size}px`;
    const inked = (line) => {
        const m = c.measureText(line);
        return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    };
    const lines = [];
    for (const word of text.split(" ")) {
        const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
        if (lines.length && inked(longer) <= width) {
            lines[lines.length - 1] = longer;
        } else {
            lines.push(word);
        }
    }
    return lines;
}

// === Brush: paint the next quote over this one, in the big pixels of the Draw tool ===
const BRUSH = 5; // Pixels across. A slide can have its own size in data-brush.
const brushTool = {
    cursor: "none",
    start(i = 0) {
        this.i = i;
        this.under = this.getLayer(i);
        this.over = this.getLayer(i + 1);
        this.cell = Math.max(W, H) / 48;
        this.columns = Math.ceil(W / this.cell);
        this.rows = Math.ceil(H / this.cell);
        this.painted = new Uint8Array(this.columns * this.rows);
        this.filling = false;
        this.last = null;
    },
    getLayer(i) {
        return this.pages ? makePage(this.pages[i % this.pages.length]) : makeLayer(i);
    },
    dab(x, y) {
        const brush = this.brush ?? BRUSH;
        const left = Math.round(x / this.cell - brush / 2), top = Math.round(y / this.cell - brush / 2);
        for (let r = Math.max(top, 0); r < Math.min(top + brush, this.rows); r++) {
            for (let c = Math.max(left, 0); c < Math.min(left + brush, this.columns); c++) this.painted[r * this.columns + c] = 1;
        }
    },
    down(x, y) {
        this.last = [x, y];
        this.dab(x, y);
    },
    move(x, y) {
        if (!this.last) return;
        const [a, b] = this.last;
        const steps = Math.ceil(Math.hypot(x - a, y - b) / this.cell) || 1;
        for (let n = 1; n <= steps; n++) this.dab(a + (x - a) * n / steps, b + (y - b) * n / steps);
        this.last = [x, y];
    },
    up() {
        this.last = null;
    },
    draw() {
        const total = this.painted.length;
        let count = this.painted.reduce((sum, value) => sum + value, 0);
        if (count > total * 0.8 && !this.last) this.filling = true; // The rest fills up on its own.
        if (this.filling) {
            for (let n = 0; n < total / 60; n++) {
                const from = Math.floor(Math.random() * total);
                for (let k = 0; k < total; k++) {
                    if (!this.painted[(from + k) % total]) {
                        this.painted[(from + k) % total] = 1;
                        count++;
                        break;
                    }
                }
            }
        }
        if (count >= total) {
            const last = this.last;
            this.start(this.i + 1);
            this.last = last;
        }
        pen.drawImage(this.under, 0, 0, W, H);
        pen.save();
        pen.beginPath();
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.columns; c++) {
                if (!this.painted[r * this.columns + c]) continue;
                let end = c;
                while (end + 1 < this.columns && this.painted[r * this.columns + end + 1]) end++;
                pen.rect(c * this.cell, r * this.cell, (end - c + 1) * this.cell, this.cell + 0.6); // No seams between the rows.
                c = end;
            }
        }
        pen.clip();
        pen.drawImage(this.over, 0, 0, W, H);
        pen.restore();
        if (pointer.inside) {
            const brush = this.brush ?? BRUSH;
            const size = brush * this.cell;
            drawOutline(Math.round(pointer.x / this.cell - brush / 2) * this.cell, Math.round(pointer.y / this.cell - brush / 2) * this.cell, size, size, this.outline);
        }
    }
};

// === Stamp: copy the quote until everything looks the same ===
const STAMP_STEP = 34; // Distance between two copies while dragging.
const stampTool = {
    cursor: "none",
    start() {
        this.print = document.createElement("canvas"); // Everything that has been stamped so far.
        this.print.width = canvas.width;
        this.print.height = canvas.height;
        this.ink = this.print.getContext("2d");
        this.ink.scale(ratio, ratio);
        this.ink.fillStyle = "#fff";
        this.ink.fillRect(0, 0, W, H);
        this.w = W > H ? W * 0.42 : W * 0.7;
        this.h = W > H ? H * 0.42 : H * 0.3;
        this.cards = QUOTES.map((_, i) => this.card(i));
        this.i = 0;
        this.last = null;
        this.stamp(W / 2, H / 2);
    },
    card(i) {
        const card = document.createElement("canvas");
        card.width = this.w * ratio;
        card.height = this.h * ratio;
        const c = card.getContext("2d");
        c.scale(ratio, ratio);
        drawQuote(c, i, 0, 0, this.w, this.h, { pad: 10, name: clamp(this.h * 0.07, 12, 30) });
        c.strokeStyle = inkOf(i);
        c.lineWidth = 2;
        c.strokeRect(1, 1, this.w - 2, this.h - 2);
        return card;
    },
    stamp(x, y) {
        this.ink.drawImage(this.cards[this.i % QUOTES.length], x - this.w / 2, y - this.h / 2, this.w, this.h);
    },
    down(x, y) {
        this.last = [x, y];
        this.stamp(x, y);
    },
    move(x, y) {
        if (!this.last) return;
        let [a, b] = this.last;
        for (let d = Math.hypot(x - a, y - b); d >= STAMP_STEP; d = Math.hypot(x - a, y - b)) {
            a += (x - a) * STAMP_STEP / d;
            b += (y - b) * STAMP_STEP / d;
            this.stamp(a, b);
        }
        this.last = [a, b];
    },
    up() {
        if (this.last) this.i++;
        this.last = null;
    },
    draw() {
        pen.drawImage(this.print, 0, 0, W, H);
        if (pointer.inside) {
            pen.drawImage(this.cards[this.i % QUOTES.length], pointer.x - this.w / 2, pointer.y - this.h / 2, this.w, this.h);
            drawOutline(pointer.x - this.w / 2, pointer.y - this.h / 2, this.w, this.h);
        }
    }
};

// === Grid: every word has its own field, and the lines between the fields can be moved ===
const FIELDS = [["#fff", "#000"], ["#e50000", "#fff"], [BLUE, "#fff"], ["#000", "#fff"]];
const gridTool = {
    cursor: "move",
    start(i = 0) {
        this.i = i;
        const rows = linesOf(i, W, H).map((line) => line.text.split(" "));
        if (quoteOf(i).name) {
            rows.at(-1).push(quoteOf(i).name.toUpperCase());
        }
        this.ys = rows.map((_, r) => r / rows.length).concat(1); // Edges of the rows, 0 to 1.
        this.rows = rows.map((words, r) => {
            // At first the fields are as wide as their words.
            const widths = words.map((word) => measureQuoteLine(word).width + 40);
            const sum = widths.reduce((a, b) => a + b);
            let x = 0;
            const xs = [0, ...widths.map((width) => x += width / sum)];
            xs[words.length] = 1;
            // Two colors further in every row, so that fields above each other differ, too.
            return { words, xs, colors: words.map((_, n) => FIELDS[(i + r * 2 + n) % FIELDS.length]) };
        });
        this.grab = null;
    },
    down(x, y) {
        // Takes the closest line on every side; the outer edges cannot be moved.
        const closest = (edges, value) => {
            const inner = edges.map((_, n) => n).slice(1, -1);
            return inner.length ? inner.reduce((a, b) => Math.abs(edges[b] - value) < Math.abs(edges[a] - value) ? b : a) : null;
        };
        const row = this.rows[clamp(this.ys.findIndex((edge) => y / H < edge) - 1, 0, this.rows.length - 1)];
        this.grab = { x, y, row, line: closest(this.ys, y / H), column: closest(row.xs, x / W), ys: [...this.ys], xs: [...row.xs], moved: false };
    },
    move(x, y) {
        const g = this.grab;
        if (!g) {
            return;
        }
        g.moved ||= Math.hypot(x - g.x, y - g.y) > 5;
        this.shift(this.ys, g.ys, g.line, (y - g.y) / H);
        this.shift(g.row.xs, g.xs, g.column, (x - g.x) / W);
    },
    // Moves one line. Lines in its way are pushed along.
    shift(edges, before, index, distance) {
        if (index === null) {
            return;
        }
        const least = 0.02;
        const last = edges.length - 1;
        const goal = clamp(before[index] + distance, least * index, 1 - least * (last - index));
        for (let n = 1; n < last; n++) {
            edges[n] = n < index ? Math.min(before[n], goal - least * (index - n))
                : n > index ? Math.max(before[n], goal + least * (n - index)) : goal;
        }
    },
    up() {
        const wasClick = this.grab && !this.grab.moved;
        this.grab = null;
        if (wasClick) {
            this.start(this.i + 1);
        }
    },
    draw() {
        this.rows.forEach((row, r) => {
            const top = Math.round(this.ys[r] * H), bottom = Math.round(this.ys[r + 1] * H);
            row.words.forEach((word, n) => {
                const left = Math.round(row.xs[n] * W), right = Math.round(row.xs[n + 1] * W);
                const w = right - left, h = bottom - top;
                pen.fillStyle = row.colors[n][0];
                pen.fillRect(left, top, w, h);
                const padX = Math.min(margin(), w * 0.12), padY = Math.min(margin(), h * 0.12);
                pen.fillStyle = row.colors[n][1];
                drawLine(pen, measureQuoteLine(word), left + padX, top + padY, w - 2 * padX, h - 2 * padY);
            });
        });
    }
};

// === Magnifier: every quote once, squashed flat except below the pointer ===
// power: how much larger the field below the pointer is. reach: how much its neighbors grow.
// lag: how slowly the glass follows the pointer, in milliseconds. wander: how slowly it moves on its own.
const GLASS = { power: 16, reach: 0.6, lag: 400, wander: 2 };
const GLASS_COLORS = [["#00ff01", "#000"], ["#000", "#00ff01"]]; // Paper and letters, in turns. The green of the slide before.
const magnifierTool = {
    cursor: "pointer", // The hand: every quote can be clicked.
    start() {
        lightbox.close(true);
        // As many rows as columns. If it does not work out evenly, some rows have one quote less.
        const rowCount = Math.round(Math.sqrt(QUOTES.length));
        this.rows = Array.from({ length: rowCount }, (_, r) => {
            const first = Math.round(r * QUOTES.length / rowCount);
            const end = Math.round((r + 1) * QUOTES.length / rowCount);
            return Array.from({ length: end - first }, (_, c) => {
                const i = first + c;
                const [paper, ink] = GLASS_COLORS[(r + c) % GLASS_COLORS.length];
                const colors = { paper, ink }; // Neighbors never have the same color.
                // A small picture for the flat field. The large one is drawn freshly, so it stays sharp.
                const picture = document.createElement("canvas");
                picture.width = Math.round(W * 0.3 * ratio);
                picture.height = Math.round(H * 0.3 * ratio);
                const small = picture.getContext("2d");
                small.scale(picture.width / W, picture.height / H);
                drawQuote(small, i, 0, 0, W, H, colors);
                return { i, colors, picture, box: { x: 0, y: 0, w: 0, h: 0 } };
            });
        });
        this.x = this.y = 0.5;
    },
    down(x, y) {
        const field = this.rows.flat().find(({ box }) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h);
        this.pressed = { x, y, field };
    },
    move() {},
    up() {},
    click() {
        const { x, y, field } = this.pressed ?? {};
        if (field && Math.hypot(pointer.x - x, pointer.y - y) < 8) openQuote(field);
        this.pressed = null;
    },
    edges(focus, size, count) {
        const weights = Array.from({ length: count }, (_, n) =>
            1 + GLASS.power * Math.exp(-0.5 * ((n + 0.5 - focus * count) / GLASS.reach) ** 2));
        const sum = weights.reduce((a, b) => a + b);
        let edge = 0;
        return [0, ...weights.map((weight) => Math.round((edge += weight / sum) * size))];
    },
    draw(now) {
        // Without a pointer the glass wanders around on its own.
        const x = pointer.inside ? pointer.x / W : 0.5 + 0.36 * Math.sin(now / (2300 * GLASS.wander));
        const y = pointer.inside ? pointer.y / H : 0.5 + 0.36 * Math.sin(now / (1700 * GLASS.wander));
        if (!lightbox.isOpen) { // It stands still while a quote is open.
            // Measured in time, so it is equally slow on every screen. Capped, so it does not jump after a break.
            const step = 1 - Math.exp(-Math.min(now - (this.last ?? now), 100) / GLASS.lag);
            this.x += (x - this.x) * step;
            this.y += (y - this.y) * step;
        }
        this.last = now;
        const ys = this.edges(this.y, H, this.rows.length);
        this.rows.forEach((row, r) => {
            const xs = this.edges(this.x, W, row.length);
            row.forEach(({ i, colors, picture, box }, c) => {
                const w = xs[c + 1] - xs[c], h = ys[r + 1] - ys[r];
                Object.assign(box, { x: xs[c], y: ys[r], w, h });
                if (w > W * 0.2 && h > H * 0.2) {
                    pen.save();
                    pen.translate(xs[c], ys[r]);
                    pen.scale(w / W, h / H);
                    drawQuote(pen, i, 0, 0, W, H, colors);
                    pen.restore();
                } else {
                    pen.drawImage(picture, xs[c], ys[r], w, h);
                }
            });
        });
    }
};

// A click on a quote opens it in a lightbox (page.js).
const lightbox = new Lightbox();

function openQuote({ i, colors, box }) {
    const width = window.innerWidth * LIGHTBOX.size, height = window.innerHeight * LIGHTBOX.size;
    const picture = document.createElement("canvas");
    picture.width = Math.round(width * ratio);
    picture.height = Math.round(height * ratio);
    picture.style.width = `${width}px`;
    picture.style.height = `${height}px`;
    const c = picture.getContext("2d");
    c.scale(picture.width / W, picture.height / H);
    drawQuote(c, i, 0, 0, W, H, colors);
    const { text, name } = quoteOf(i);
    const source = canvas;
    lightbox.open(picture, name ? `${text} ${name}` : text, () => {
        const slide = source.getBoundingClientRect(); // Squashed while the page scrolls.
        const sx = slide.width / W, sy = slide.height / H;
        return { x: slide.left + box.x * sx, y: slide.top + box.y * sy, width: box.w * sx, height: box.h * sy };
    });
}

// --- Examples in the texts at the beginning ---
// A click on an example (class="example" in index.html) opens the quote it comes from (#example-quotes), in the same
// lightbox as a quote in the magnifier, but white on blue. It grows out of the sentence that was clicked.
const EXAMPLE_COLORS = { paper: BLUE, ink: "#fff" };

function readExample(example) {
    const source = document.getElementById(example.dataset.quote);
    return source && { text: source.querySelector("p").textContent.trim(), name: source.querySelector("cite")?.textContent.trim() ?? "" };
}

// The size of the open lightbox, and the same margins as margin() and nameSize(), but measured on the window:
// no tool may have been used yet.
function exampleBox() {
    const across = window.innerWidth;
    return {
        width: across * LIGHTBOX.size, height: window.innerHeight * LIGHTBOX.size,
        pad: clamp(across * 14 / 1440, 8, 24), name: clamp(across * 48 / 1440, 22, 64)
    };
}

function openExample(example) {
    const quote = readExample(example);
    if (!quote) return;
    const { width, height, pad, name } = exampleBox();
    const scale = window.devicePixelRatio || 1;
    const picture = document.createElement("canvas");
    picture.width = Math.round(width * scale);
    picture.height = Math.round(height * scale);
    picture.style.width = `${width}px`;
    picture.style.height = `${height}px`;
    const c = picture.getContext("2d");
    c.scale(scale, scale);
    picture.className = "lightbox-example";
    drawQuote(c, 0, 0, 0, width, height, { ...EXAMPLE_COLORS, quote, pad, name });
    lightbox.open(picture, `${quote.text} ${quote.name}`, () => {
        const { left, top, width, height } = example.getBoundingClientRect();
        return { x: left, y: top, width, height };
    });
}

document.querySelectorAll(".example[data-quote]").forEach((example) => {
    example.tabIndex = 0;
    example.setAttribute("role", "button");
    example.setAttribute("aria-haspopup", "dialog");
    example.title = "Open the quote";
    example.addEventListener("click", () => {
        if (document.getSelection().isCollapsed) { // Not when the text was being marked.
            openExample(example);
        }
    });
    example.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openExample(example);
        }
    });
});

// These quotes are long: finding their line breaks measures thousands of possible lines. That is done in advance,
// when the browser has nothing else to do, so that a click only has to choose among them (page.js keeps them).
document.fonts.load('700 100px "Inter"').finally(() => {
    const whenIdle = window.requestIdleCallback ?? ((task) => setTimeout(task, 300));
    document.querySelectorAll(".example[data-quote]").forEach((example) => whenIdle(() => {
        const quote = readExample(example);
        const { width, height, pad, name } = exampleBox();
        if (quote) linesOf(0, width - 2 * pad, height - 2.6 * pad - name, quote.text); // As in drawQuote().
    }));
});

// === Bitmap: only blue or white pixels, and the pointer decides how many there are ===
const PIXELS = { fewest: 9, most: 360 }; // Across the longer side.
const PIXEL_COLORS = { paper: BLUE, ink: "#fff" }; // Like the section of the Draw tool below.
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const EDGES = { left: 0.15, right: 0.85 }; // Where the fewest and the most pixels are reached, as parts of the width.
const SWEEP = { time: 4500, rest: 1400 }; // Without a pointer, the pixels go back and forth by themselves: milliseconds
// for one way, and how long they wait on the right.
const bitmapTool = {
    cursor: "pointer", // The slide is a link to 128kb.eu (index.html).
    text: document.querySelector('[data-tool="bitmap"]')?.dataset.text, // Written in index.html. Without it, the quotes are shown.
    start(i = 0) {
        this.i = i;
        this.level ??= 0.2; // 0 = fewest pixels, 1 = most.
        this.goal ??= 0.2;
        this.way ??= 1; // Where the pixels go by themselves: 1 = to the right, -1 = back to the left.
        this.small ??= document.createElement("canvas");
        this.isSpent = false;
    },
    down() {},
    move() {},
    up() {},
    draw(now) {
        const passed = Math.min(now - (this.last ?? now), 50);
        this.last = now;
        if (pointer.inside) {
            this.goal = clamp((pointer.x / W - EDGES.left) / (EDGES.right - EDGES.left), 0, 1);
        } else if (pointer.isRight) {
            this.goal = 1; // On the scroll bar: the quote stays completely visible.
        } else if (reducedMotion.matches) {
            this.goal = 0.5;
        } else if (this.goal < 1 || this.way < 0 && now > this.restUntil) {
            this.goal = clamp(this.goal + this.way * passed / SWEEP.time, 0, 1); // This shows how it works.
        }
        this.level += (this.goal - this.level) * 0.2;
        // They turn around at both ends.
        if (this.level > 0.97 && this.way > 0) {
            this.way = -1;
            this.restUntil = now + SWEEP.rest;
        } else if (this.level < 0.03) {
            this.way = 1;
        }
        // On the left nothing can be read any more. That is where the quotes change.
        if (this.level < 0.03 && !this.isSpent) {
            this.start(this.i + 1);
            this.isSpent = true;
        } else if (this.level > 0.12) {
            this.isSpent = false;
        }
        if (this.goal === 1 && this.level > 0.98) {
            drawQuote(pen, this.i, 0, 0, W, H, { ...PIXEL_COLORS, ...TITLE_PAD(), text: this.text }); // All the way to the right: no pixels any more.
        } else {
            this.drawPixels();
        }
    },
    drawPixels() {
        const across = PIXELS.fewest * (PIXELS.most / PIXELS.fewest) ** this.level;
        const cell = Math.max(W, H) / across;
        const columns = Math.max(Math.round(W / cell), 1), rows = Math.max(Math.round(H / cell), 1);
        this.small.width = columns;
        this.small.height = rows;
        const c = this.small.getContext("2d", { willReadFrequently: true });
        c.scale(columns / W, rows / H);
        drawQuote(c, this.i, 0, 0, W, H, { paper: null, ink: PIXEL_COLORS.ink, ...TITLE_PAD(), text: this.text });
        const picture = c.getImageData(0, 0, columns, rows);
        for (let n = 0; n < columns * rows; n++) {
            const limit = (DITHER[(Math.floor(n / columns) % 4) * 4 + n % columns % 4] + 0.5) * 16;
            picture.data.fill(255, n * 4, n * 4 + 3); // White, every pixel is either there or not.
            picture.data[n * 4 + 3] = picture.data[n * 4 + 3] > limit ? 255 : 0;
        }
        c.putImageData(picture, 0, 0);
        pen.fillStyle = PIXEL_COLORS.paper;
        pen.fillRect(0, 0, W, H);
        pen.imageSmoothingEnabled = false;
        pen.drawImage(this.small, 0, 0, W, H);
        pen.imageSmoothingEnabled = true;
    }
};

// === Tape: pull strips of tape, with the quote printed on them ===
const TAPES = [["#e50000", "#fff"], ["#000", "#fff"], [BLUE, "#fff"]];
const MOST_TAPES = 12; // After that the oldest one comes off.
const tapeTool = {
    cursor: "none",
    start() {
        this.wide = Math.min(W, H) * 0.16;
        this.tapes = [];
        this.i = 0;
        this.grab = null;
        this.stick(-W * 0.02, H * 0.36, W * 1.02, H * 0.2);
    },
    stick(x, y, ex, ey) {
        const tape = { i: this.i++, x, y, ex, ey, drop: 0, speed: 0, turn: 0 };
        this.tapes.push(tape);
        const sticking = this.tapes.filter((one) => !one.isOff);
        if (sticking.length > MOST_TAPES) {
            sticking[0].isOff = true;
        }
        return tape;
    },
    down(x, y) {
        this.grab = this.stick(x, y, x, y);
    },
    move(x, y) {
        if (this.grab) {
            Object.assign(this.grab, { ex: x, ey: y });
        }
    },
    up() {
        const tape = this.grab;
        this.grab = null;
        if (tape && Math.hypot(tape.ex - tape.x, tape.ey - tape.y) < this.wide * 0.5) {
            this.tapes.splice(this.tapes.indexOf(tape), 1); // Too short to stick.
            this.i--;
        }
    },
    draw() {
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, W, H);
        for (const tape of this.tapes) {
            if (tape.isOff) {
                tape.speed += H * 0.0012;
                tape.drop += tape.speed;
                tape.turn += 0.006;
            }
            this.drawTape(tape);
        }
        this.tapes = this.tapes.filter((tape) => tape.drop < H * 2);
        if (pointer.inside) {
            const [paper] = TAPES[(this.grab?.i ?? this.i) % TAPES.length];
            const r = this.wide * 0.62;
            pen.lineWidth = r * 0.55;
            for (const [color, more] of [["#fff", 5], [paper, 0]]) {
                pen.strokeStyle = color;
                pen.lineWidth = r * 0.55 + more;
                pen.beginPath();
                pen.arc(pointer.x, pointer.y, r * 0.72, 0, Math.PI * 2);
                pen.stroke();
            }
        }
    },
    drawTape({ i, x, y, ex, ey, drop, turn }) {
        const length = Math.hypot(ex - x, ey - y);
        if (length < 4) {
            return;
        }
        const [paper, ink] = TAPES[i % TAPES.length];
        const h = this.wide, teeth = 8, tooth = h / teeth / 2;
        let angle = Math.atan2(ey - y, ex - x);
        if (Math.abs(angle) > Math.PI / 2) {
            angle += Math.PI; // The letters never stand on their heads.
        }
        pen.save();
        pen.translate((x + ex) / 2, (y + ey) / 2 + drop);
        pen.rotate(angle + turn);
        pen.fillStyle = paper;
        pen.beginPath();
        for (let n = 0; n <= teeth * 2; n++) {
            pen.lineTo(-length / 2 + (n % 2) * tooth, -h / 2 + n * tooth);
        }
        for (let n = teeth * 2; n >= 0; n--) {
            pen.lineTo(length / 2 + (n % 2) * tooth, -h / 2 + n * tooth);
        }
        pen.fill();
        const { text, name } = quoteOf(i);
        const pad = Math.min(h * 0.3, length * 0.15);
        pen.fillStyle = ink;
        drawLine(pen, measureQuoteLine(`${text} ${name}`.trim().toUpperCase()), -length / 2 + pad, -h * 0.36, length - 2 * pad, h * 0.72);
        pen.restore();
    }
};

// === Box: draw a box, and the quote breaks and stretches until it fills it exactly ===
// Place and size are yours, the color is up to the tool. Inspired by the Mono-Tool by Lena Weber (aspektedesrasters.de).
const BOXES = { columns: 48, most: 26 }; // Squares of the grid across; more boxes than this remove the oldest one.
const BOX_COLORS = ["#e50000", "#000", BLUE];
const boxTool = {
    cursor: "crosshair",
    start() {
        this.cell = W / Math.round(W > H ? BOXES.columns : BOXES.columns / 2);
        this.boxes = [];
        this.next = 0; // The quote for the next box.
        this.box = null;
        this.from = null;
    },
    snap(value) {
        return Math.round(Math.round(value / this.cell) * this.cell * ratio) / ratio; // Whole pixels, for clean edges.
    },
    add() {
        const color = this.boxes.length ? (this.boxes.at(-1).color + 1 + Math.floor(Math.random() * (BOX_COLORS.length - 1))) % BOX_COLORS.length : 0;
        const box = { x: 0, y: 0, w: 0, h: 0, i: this.next++, color, isTurned: false, picture: document.createElement("canvas") };
        this.boxes.push(box);
        if (this.boxes.length > BOXES.most) this.boxes.shift();
        return box;
    },
    down(x, y) {
        this.from = [x, y];
        this.box = null;
    },
    move(x, y) {
        if (!this.from) return;
        const [left, top] = this.from.map((value) => this.snap(value));
        const right = this.snap(x), bottom = this.snap(y);
        if (right === left || bottom === top) return;
        this.box ??= this.add();
        Object.assign(this.box, { x: Math.min(left, right), y: Math.min(top, bottom), w: Math.abs(right - left), h: Math.abs(bottom - top) });
    },
    up() {
        if (this.from && !this.box) {
            // Only a click: the quote in this box turns and fits itself again.
            const [x, y] = this.from;
            const hit = this.boxes.findLast((box) => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h);
            if (hit) hit.isTurned = !hit.isTurned;
        }
        this.from = null;
        this.box = null;
    },
    // Draws the quote into the picture of its box, only when the box has changed.
    fit(box) {
        const size = `${box.w} ${box.h} ${box.isTurned}`;
        if (box.size === size) return;
        box.size = size;
        box.picture.width = Math.max(Math.round(box.w * ratio), 1);
        box.picture.height = Math.max(Math.round(box.h * ratio), 1);
        const c = box.picture.getContext("2d");
        c.scale(ratio, ratio);
        let { w, h } = box;
        if (box.isTurned) {
            c.translate(0, h);
            c.rotate(-Math.PI / 2);
            [w, h] = [h, w];
        }
        const short = Math.min(w, h);
        drawQuote(c, box.i, 0, 0, w, h, { paper: BOX_COLORS[box.color], ink: "#fff",
            pad: clamp(short * 0.035, 2, margin()), name: clamp(short * 0.09, 5, nameSize()) });
    },
    draw() {
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, W, H);
        for (const box of this.boxes) {
            this.fit(box);
            pen.drawImage(box.picture, box.x, box.y, box.w, box.h);
        }
        if (this.box) {
            const { x, y, w, h, color } = this.box;
            pen.strokeStyle = color === 0 ? "#000" : "#e50000";
            pen.lineWidth = 2;
            pen.strokeRect(x - 3, y - 3, w + 6, h + 6);
        }
    }
};

// A quote as a "paint": whatever is drawn with it shows that part of the quote.
function makePaint(c, i, paper) {
    const paint = c.createPattern(makeLayer(i, { paper, ink: "#fff" }), "no-repeat");
    paint.setTransform(new DOMMatrix().scale(1 / ratio));
    return paint;
}

// === Colors: an empty sheet, and every color reveals another quote ===
const REVEAL = ["#e50000", BLUE, "#000", "#ff8ab5"]; // One for every quote, in this order.
const COLOR_BRUSH = 0.28; // Width of the brush, as a part of the shorter side of the window.
const colorsTool = {
    cursor: "none",
    start() {
        this.wide = Math.min(W, H) * COLOR_BRUSH;
        this.count = Math.min(QUOTES.length, REVEAL.length);
        this.sheet = document.createElement("canvas");
        this.sheet.width = canvas.width;
        this.sheet.height = canvas.height;
        this.art = this.sheet.getContext("2d");
        this.art.scale(ratio, ratio);
        this.art.lineCap = this.art.lineJoin = "round";
        // Painting with a picture of the whole quote: only the painted part of it appears.
        this.paints = Array.from({ length: this.count }, (_, i) => makePaint(this.art, i, REVEAL[i]));
        this.last = null;
        this.makeButtons();
        this.choose(this.color ?? 0);
    },
    makeButtons() {
        this.palette?.remove();
        this.palette = document.createElement("div");
        this.palette.className = "quote-colors";
        [...REVEAL.slice(0, this.count), "#fff"].forEach((color, n) => {
            const button = document.createElement("button");
            button.type = "button";
            button.style.background = color;
            button.ariaLabel = n < this.count ? `Color ${n + 1}` : "Eraser";
            button.addEventListener("click", () => this.choose(n));
            this.palette.append(button);
        });
        canvas.after(this.palette);
    },
    choose(n) {
        this.color = n;
        [...this.palette.children].forEach((button, k) => button.ariaPressed = String(k === n));
    },
    stroke(x, y, ex, ey, color) {
        this.art.strokeStyle = this.paints[color] ?? "#fff"; // The last button is the eraser.
        this.art.lineWidth = this.wide;
        this.art.beginPath();
        this.art.moveTo(x, y);
        this.art.lineTo(ex, ey + (x === ex && y === ey ? 0.01 : 0));
        this.art.stroke();
    },
    down(x, y) {
        this.last = [x, y];
        this.stroke(x, y, x, y, this.color);
    },
    move(x, y) {
        if (!this.last) return;
        this.stroke(...this.last, x, y, this.color);
        this.last = [x, y];
    },
    up() {
        this.last = null;
    },
    draw() {
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, W, H);
        pen.drawImage(this.sheet, 0, 0, W, H);
        if (pointer.inside && !pointer.isTouch) {
            const isEraser = this.color === this.count;
            pen.beginPath();
            pen.arc(pointer.x, pointer.y, this.wide / 2, 0, Math.PI * 2);
            pen.lineWidth = 7;
            pen.strokeStyle = "#fff";
            pen.stroke();
            pen.lineWidth = isEraser ? 1.5 : 4;
            pen.strokeStyle = isEraser ? "#000" : REVEAL[this.color];
            pen.stroke();
        }
    }
};

// --- The slides around the tools ---
const tools = { brush: brushTool, stamp: stampTool, grid: gridTool, magnifier: magnifierTool, bitmap: bitmapTool, tape: tapeTool,
    box: boxTool, colors: colorsTool };
const slides = [...document.querySelectorAll(".quote-tool")].map((section) => {
    const canvas = section.querySelector("canvas");
    const tool = Object.create(tools[section.dataset.tool]); // Its own copy, so that two slides can have the same tool.
    tool.pages = readPages(section);
    if (section.dataset.brush) {
        tool.brush = Number(section.dataset.brush);
    }
    if (section.dataset.outline) {
        tool.outline = section.dataset.outline;
    }
    const slide = { section, canvas, pen: canvas.getContext("2d"), pointer: { x: 0, y: 0, inside: false },
        tool, size: "", isVisible: false };
    for (const { title } of tool.pages ?? []) {
        title.addEventListener("load", () => slide.size = ""); // Start again, now with this title.
    }
    return slide;
});

function use(slide) {
    ({ canvas, pen, pointer } = slide);
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const size = `${slide.section.offsetWidth} ${slide.section.offsetHeight} ${density}`;
    W = slide.section.offsetWidth;
    H = slide.section.offsetHeight;
    ratio = density;
    if (slide.size !== size || canvas.width === 0) {
        canvas.width = Math.round(W * ratio);
        canvas.height = Math.round(H * ratio);
    }
    if (slide.size !== size) {
        // First time, or the window has changed: start from the beginning.
        slide.size = size;
        canvas.style.cursor = slide.tool.cursor;
        slide.tool.start();
    }
}

for (const slide of slides) {
    const { tool } = slide;
    let waiting = null; // A finger that may still want to scroll.
    let isPressed = false;

    const follow = (event) => {
        use(slide);
        const box = canvas.getBoundingClientRect(); // Squashed while the page scrolls.
        pointer.x = (event.clientX - box.left) * W / box.width;
        pointer.y = (event.clientY - box.top) * H / box.height;
        pointer.inside = true;
        pointer.isRight = false;
        pointer.isTouch = event.pointerType === "touch";
    };
    const press = (x, y) => {
        isPressed = true;
        tool.down(x, y);
    };

    slide.canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !event.isPrimary) {
            return;
        }
        follow(event);
        if (event.pointerType === "touch") {
            waiting = { x: pointer.x, y: pointer.y };
        } else {
            canvas.setPointerCapture(event.pointerId);
            press(pointer.x, pointer.y);
        }
    });
    slide.canvas.addEventListener("pointermove", (event) => {
        if (!event.isPrimary) {
            return;
        }
        follow(event);
        if (waiting) {
            // Moving up or down scrolls the page, anything else uses the tool.
            if (Math.abs(pointer.x - waiting.x) < 6) {
                return;
            }
            press(waiting.x, waiting.y);
            waiting = null;
        }
        tool.move(pointer.x, pointer.y);
    });
    slide.canvas.addEventListener("pointerup", (event) => {
        if (!event.isPrimary) {
            return;
        }
        follow(event);
        if (waiting) {
            press(waiting.x, waiting.y); // A tap.
            waiting = null;
        }
        if (isPressed) {
            isPressed = false;
            tool.up();
        }
        pointer.inside = event.pointerType !== "touch";
    });
    slide.canvas.addEventListener("click", () => {
        use(slide);
        tool.click?.();
    });
    slide.canvas.addEventListener("pointercancel", () => {
        use(slide);
        waiting = null;
        pointer.inside = false;
        if (isPressed) {
            isPressed = false;
            tool.up();
        }
    });
    slide.canvas.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") {
            slide.pointer.inside = false;
            slide.pointer.isRight = event.clientX > slide.canvas.getBoundingClientRect().right - 20; // Scroll bar.
        }
    });
}

// Only the tools in the window are drawn.
let isRunning = false;

function drawTools(now) {
    const visible = slides.filter((slide) => slide.isVisible);
    for (const slide of visible) {
        use(slide);
        pen.setTransform(ratio, 0, 0, ratio, 0, 0);
        slide.tool.draw(now);
    }
    isRunning = visible.length > 0;
    if (isRunning) {
        requestAnimationFrame(drawTools);
    }
}

document.fonts.load('700 100px "Inter"').finally(() => {
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            const slide = slides.find((one) => one.section === entry.target);
            slide.isVisible = entry.isIntersecting;
            if (!slide.isVisible) {
                slide.canvas.width = slide.canvas.height = 0; // Frees the memory; use() brings it back.
            }
        }
        if (!isRunning) {
            isRunning = true;
            requestAnimationFrame(drawTools);
        }
    });
    slides.forEach((slide) => observer.observe(slide.section));
});

})();
