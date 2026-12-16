// Scrolling works like on veravandeseyp.com: it is completely normal, and nothing holds or pulls while you scroll.
// Only when nothing has happened for a while and the page stands between two sections, it glides to the one that is
// bigger at the moment, forwards or backwards, so that it fills the window. Inside of long sections (the texts and the definition) it stays where it is.

(() => {

const GLIDE_WAIT = 250; // Milliseconds without scrolling, moving the mouse or pressing a key before it glides.
const AUTO_NEXT = 0; // Milliseconds after which a full section moves on by itself. 0 = never. The other site: 8000.

const sections = [...document.querySelector("main").children];
const story = document.querySelector(".tool-story");

let glideTimer = null;
let nextTimer = null;
let isPressed = false;

// All ways between two places that fill the window.
function getWays() {
    const height = window.innerHeight;
    const end = document.documentElement.scrollHeight - height;
    const ways = [];
    let from = null; // The last position at which the section before fills the window.
    for (const section of sections) {
        const box = section.getBoundingClientRect();
        if (box.height === 0) {
            continue; // Not shown on phones.
        }
        const top = box.top + window.scrollY;
        if (from !== null && top - from > 2) {
            ways.push({ from, to: Math.min(top, end) });
        }
        from = top + Math.max(box.height - height, 0);
        if (section === story) {
            // The definition slides in: either only "TOOLS?" is there, or all of it.
            ways.push({ from: top + STORY_ALONE * height, to: top + (STORY_ALONE + STORY_SLIDE) * height });
        }
    }
    return ways;
}

function glide() {
    if (isPressed || reducedMotion.matches || document.querySelector("dialog[open]")) { // A quote is open.
        return;
    }
    const y = window.scrollY;
    const way = getWays().find((way) => y > way.from + 1 && y < way.to - 1);
    if (way) {
        // Halfway, both sections are equally big. A mouse wheel moves in small notches, so after a wheel the page
        // goes on in the direction it was turned.
        const isNextBigger = wheelSide ? wheelSide > 0 : y >= (way.from + way.to) / 2;
        window.scrollTo({ top: isNextBigger ? way.to : way.from, behavior: "smooth" });
    }
}

function goOn() {
    const next = getWays().find((way) => Math.abs(window.scrollY - way.from) <= 1);
    if (next && !isPressed && !reducedMotion.matches) {
        window.scrollTo({ top: next.to, behavior: "smooth" });
    }
}

function restartTimers() {
    clearTimeout(glideTimer);
    clearTimeout(nextTimer);
    glideTimer = setTimeout(glide, GLIDE_WAIT);
    if (AUTO_NEXT > 0) {
        nextTimer = setTimeout(goOn, AUTO_NEXT);
    }
}

for (const type of ["scroll", "wheel", "pointermove", "keydown", "touchmove"]) {
    window.addEventListener(type, restartTimers, { passive: true, capture: true });
}
window.addEventListener("pointerdown", () => {
    isPressed = true;
    restartTimers();
}, true);
// A finger that scrolls ends with "pointercancel" but is still there until "touchend".
window.addEventListener("pointerup", release, true);
window.addEventListener("pointercancel", release, true);
window.addEventListener("touchend", release, { passive: true, capture: true });
function release() {
    isPressed = false;
    restartTimers();
}

// --- A mouse wheel scrolls as smoothly as a trackpad ---
// A trackpad sends many small movements, and the browser scrolls with them. A mouse wheel jumps by about 100 pixels
// for every notch, so all that moves with the scrolling (the squashed titles, the definition, ...) would jump too.
// Its notches are added to a goal here, and the page glides there: it covers two thirds of the remaining way
// in WHEEL_EASE milliseconds, then the next two thirds, and so on.
const WHEEL_EASE = 90;
let wheelGoal = null;
let wheelFrame = null;
let wheelTime = 0;
let lastWheel = 0;
let isMouseWheel = false;
let wheelSide = 0; // 1 or -1: the direction of the last mouse wheel, until something else moves the page.

function isFromMouse(event, gap) {
    if (event.deltaMode !== 0) {
        return true; // Counted in lines or pages: only wheels do that.
    }
    if (event.wheelDeltaY !== undefined && event.deltaY !== 0) {
        // Chrome and Safari: for a trackpad the old value is always -3 times the new one, for a wheel it is not.
        return Math.abs(event.wheelDeltaY + 3 * event.deltaY) > 3;
    }
    // Other browsers: a trackpad moves in small steps, also sideways, and swinging on it sends its bigger ones
    // right after each other.
    return event.deltaX === 0 && Math.abs(event.deltaY) >= 50 && (gap > 80 || isMouseWheel);
}

window.addEventListener("wheel", (event) => {
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    // Already handled (a held shape, a swipe through the long quote), zooming, or no gliding wanted.
    isMouseWheel = !event.defaultPrevented && !event.ctrlKey && !reducedMotion.matches && isFromMouse(event, gap);
    if (!isMouseWheel) {
        stopWheel();
        wheelSide = 0;
        return;
    }
    event.preventDefault();
    wheelSide = Math.sign(event.deltaY) || wheelSide;
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
    const end = document.documentElement.scrollHeight - window.innerHeight;
    wheelGoal = Math.min(Math.max((wheelGoal ?? window.scrollY) + event.deltaY * unit, 0), end);
    if (!wheelFrame) {
        wheelTime = now;
        wheelFrame = requestAnimationFrame(stepWheel);
    }
}, { passive: false });

function stepWheel(time) {
    const elapsed = Math.max(time - wheelTime, 0);
    wheelTime = time;
    const y = window.scrollY;
    const left = wheelGoal - y;
    // The browser rounds the position to whole pixels, so every step is at least one.
    const step = Math.sign(left) * Math.max(Math.abs(left) * (1 - Math.exp(-elapsed / WHEEL_EASE)), 1);
    if (Math.abs(left) <= 1) {
        window.scrollTo({ top: wheelGoal, behavior: "instant" });
        wheelGoal = wheelFrame = null;
        return;
    }
    window.scrollTo({ top: y + step, behavior: "instant" });
    wheelFrame = requestAnimationFrame(stepWheel);
}

// Grabbing something, pressing a key or using a trackpad ends the gliding where the page is.
function stopWheel() {
    cancelAnimationFrame(wheelFrame);
    wheelGoal = wheelFrame = null;
}
for (const type of ["pointerdown", "keydown", "touchstart"]) {
    window.addEventListener(type, () => {
        stopWheel();
        wheelSide = 0;
    }, { passive: true, capture: true });
}

// When the window changes its size (going fullscreen), the section that was in place stays in place.
let anchor = null;
function rememberSection() {
    anchor = sections.find((section) => section.offsetHeight && Math.abs(section.getBoundingClientRect().top) < 3) ?? null;
}
window.addEventListener("scroll", rememberSection, { passive: true });
window.addEventListener("resize", () => {
    if (anchor) {
        window.scrollTo({ top: anchor.getBoundingClientRect().top + window.scrollY, behavior: "instant" });
    }
});
rememberSection();

})();
