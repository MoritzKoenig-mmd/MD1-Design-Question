let radiusXSlider;
let radiusYSlider;
let rotationSlider;
// Each orbit entry includes the local image path and its source link.
const imageItems = [
    { path: "assets/Tools/Screenshot 2026-12-11 at 09.32.51.png", link: "https://www.aspektedesrasters.de", type: "native range", library: "no library", position: "bottom-left", styling: "restyled", tech: "p5.js", count: "4–9", precision: "slider only", panel: "pinned", controls: "colour & tone", interaction: "sliders", share: "canvas-first", look: "playful" },
    { path: "assets/Tools/Screenshot 2026-12-11 at 09.34.03.png", link: "https://jake-welch-design.github.io/gradient-flower-tool/", type: "native range", library: "no library", position: "top-left", styling: "hairline", tech: "p5.js", count: "4–9", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/Screenshot 2026-12-11 at 09.34.37.png", link: "https://www.tooooools.app/animate/slide", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "p5.js", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "uploading", share: "control-heavy", look: "minimal" },
    { path: "assets/Tools/type-garden.png", link: "https://type-garden.vercel.app", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "typing", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/reaction-diffusion-explorer-tool.png", link: "https://www.karlsims.com/rdtool.html?s=wfM2r", type: "hand-built", library: "no library", position: "below the fold", styling: "hand-built", tech: "plain HTML/JS", count: "10+", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "control-heavy", look: "system default" },
    { path: "assets/Tools/liquid-type.png", link: "https://liquid-type.vercel.app", type: "native range", library: "no library", position: "bottom-right", styling: "restyled", tech: "plain HTML/JS", count: "1–3", precision: "slider + number", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "balanced", look: "app UI" },
    { path: "assets/Tools/logofx.png", link: "https://logofx.app/studio", type: "UI library", library: "DialKit", position: "bottom-right", styling: "library default", tech: "React", count: "10+", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "balanced", look: "app UI" },
    { path: "assets/Tools/wigglypaint.png", link: "https://wigglypaint.com/de/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "drawing & dragging", share: "balanced", look: "playful" },
    { path: "assets/Tools/conservation.png", link: "https://conservation.constraint.systems", type: "UI library", library: "Radix", position: "bottom-center", styling: "library default", tech: "React", count: "4–9", precision: "slider only", panel: "scrolls", controls: "unlabelled", interaction: "sliders", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/brik.png", link: "https://brik.space/tools/typography-dvd-004-mo4874f0", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "sliders", share: "balanced", look: "app UI" },
    { path: "assets/Tools/stippling-effect-online.png", link: "https://www.tooooools.app/effects/stipping", type: "native range", library: "no library", position: "middle-left", styling: "restyled", tech: "p5.js", count: "10+", precision: "slider + number", panel: "scrolls", controls: "colour & tone", interaction: "sliders", share: "control-heavy", look: "minimal" },
    { path: "assets/Tools/throwie.png", link: "https://throwie.app", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "uploading", share: "balanced", look: "minimal" },
    { path: "assets/Tools/bitmap.png", link: "https://bitmap.designfamilymarket.com/#/", type: "UI library", library: "Quasar", position: "middle-left", styling: "library default", tech: "Vue", count: "1–3", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "uploading", share: "balanced", look: "playful" },
    { path: "assets/Tools/space-type-generator.png", link: "https://spacetypegenerator.com", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "p5.js", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "typing", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/stoer-editor.png", link: "https://robinkiesel.de/stoer.html", type: "native range", library: "no library", position: "bottom-center", styling: "hairline", tech: "p5.js", count: "4–9", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "balanced", look: "playful" },
    { path: "assets/Tools/generated-space.png", link: "https://generated.space/sketch/ballots-client/", type: "GUI library", library: "dat.GUI", position: "middle-right", styling: "library default", tech: "p5.js", count: "10+", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/globs-designer.png", link: "https://www.globs.design", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "drawing & dragging", share: "balanced", look: "app UI" },
    { path: "assets/Tools/halftone-maker.png", link: "https://halftonemaker.com", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "uploading", share: "balanced", look: "app UI" },
    { path: "assets/Tools/grid-type.png", link: "https://www.grid-type.com/type-tool/triangle", type: "native range", library: "no library", position: "top-center", styling: "browser default", tech: "React", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "drawing & dragging", share: "balanced", look: "minimal" },
    { path: "assets/Tools/rogo.png", link: "https://vanity-ibex.xyz/lab/rogo_rework/", type: "GUI library", library: "Tweakpane", position: "top-left", styling: "library default", tech: "p5.js", count: "10+", precision: "slider only", panel: "pinned", controls: "motion & time", interaction: "drawing & dragging", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/playdither-1-bit-image-processor.png", link: "https://potch.me/demos/playdither/", type: "native range", library: "no library", position: "middle-left", styling: "browser default", tech: "plain HTML/JS", count: "4–9", precision: "slider + number", panel: "scrolls", controls: "colour & tone", interaction: "uploading", share: "balanced", look: "system default" },
    { path: "assets/Tools/sashiko-design-generator.png", link: "https://www.forresto.com/sashiko", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "typing", share: "balanced", look: "playful" },
    { path: "assets/Tools/type-typography-3-sec-graphic.jpg", link: "https://studiostudio.be/3secgraphic/", type: "native range", library: "no library", position: "middle-left", styling: "hairline", tech: "p5.js", count: "4–9", precision: "slider + number", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "minimal" },
    { path: "assets/Tools/type-typography-atery-tool.jpg", link: "https://www.atery.artikulierung.ch/121_tool/", type: "native range", library: "no library", position: "top-center", styling: "browser default", tech: "p5.js", count: "4–9", precision: "slider + number", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "balanced", look: "system default" },
    { path: "assets/Tools/type-typography-blackmetalizer.jpg", link: "https://blackmetalizer.app/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "typing", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/type-typography-burrow-lab.jpg", link: "https://demo.burrowlab.com/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "number only", panel: "no slider", controls: "no sliders", interaction: "typing", share: "canvas-first", look: "app UI" },
    { path: "assets/Tools/type-typography-coded-typeface.jpg", link: "https://mikevandersanden.com/tools/coded-typeface/", type: "GUI library", library: "dat.GUI", position: "top-right", styling: "library default", tech: "p5.js", count: "4–9", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/type-typography-connection.jpg", link: "https://ywtypoexp.vercel.app/connection.html", type: "native range", library: "no library", position: "bottom-center", styling: "hairline", tech: "p5.js", count: "1–3", precision: "slider only", panel: "pinned", controls: "randomness & noise", interaction: "drawing & dragging", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/type-typography-dinamo-font-gauntlet.jpg", link: "https://fontgauntlet.com/", type: "hand-built", library: "no library", position: "top-left", styling: "hand-built", tech: "Vue", count: "1–3", precision: "slider + number", panel: "scrolls", controls: "form & layout", interaction: "uploading", share: "balanced", look: "app UI" },
    { path: "assets/Tools/type-typography-dismal.jpg", link: "https://matijaresman.github.io/dismal/", type: "native range", library: "no library", position: "top-center", styling: "browser default", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "canvas-first", look: "system default" },
    { path: "assets/Tools/type-typography-dots.jpg", link: "https://dots.jahnkoutrios.ch/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "p5.js", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "drawing & dragging", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/type-typography-drawing-type.jpg", link: "https://lauraketting.nl/typetool/index.html", type: "native range", library: "no library", position: "top-right", styling: "browser default", tech: "plain HTML/JS", count: "1–3", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "drawing & dragging", share: "canvas-first", look: "system default" },
    { path: "assets/Tools/type-typography-enfont-terrible.jpg", link: "https://enfont-terrible.com/", type: "native range", library: "no library", position: "bottom-left", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "randomness & noise", interaction: "typing", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/type-typography-flexible-motion-grid.jpg", link: "https://tll-creativecoding.com/motion-grid.html", type: "native range", library: "no library", position: "middle-right", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "balanced", look: "minimal" },
    { path: "assets/Tools/type-typography-form-generator.jpg", link: "https://fohnef.xyz", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "buttons & presets", share: "balanced", look: "minimal" },
    { path: "assets/Tools/graphics-2p4d.jpg", link: "https://estebanver.net/tools/2p4d/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "drawing & dragging", share: "control-heavy", look: "developer panel" },
    { path: "assets/Tools/graphics-ascii-automata.jpg", link: "https://hlnet.neocities.org/ascii-automata/", type: "native range", library: "no library", position: "top-right", styling: "browser default", tech: "plain HTML/JS", count: "4–9", precision: "slider + number", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "control-heavy", look: "playful" },
    { path: "assets/Tools/graphics-circle-square-triangle.jpg", link: "https://nicolastilly.github.io/Circle-Square-Triangle/", type: "native range", library: "no library", position: "top-left", styling: "browser default", tech: "p5.js", count: "1–3", precision: "slider + number", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/graphics-glitch-art-generator.jpg", link: "https://glitchart.io/", type: "UI library", library: "Angular Material", position: "bottom-right", styling: "library default", tech: "plain HTML/JS", count: "1–3", precision: "slider only", panel: "scrolls", controls: "randomness & noise", interaction: "buttons & presets", share: "balanced", look: "app UI" },
    { path: "assets/Tools/graphics-greetizify.jpg", link: "https://greetizify.studiodev.xyz/", type: "native range", library: "no library", position: "top-left", styling: "hairline", tech: "React", count: "4–9", precision: "slider only", panel: "scrolls", controls: "mixed", interaction: "sliders", share: "balanced", look: "minimal" },
    { path: "assets/Tools/graphics-loominous.jpg", link: "https://yuinchien.com/projects/loominous/", type: "GUI library", library: "Tweakpane", position: "bottom-right", styling: "library default", tech: "plain HTML/JS", count: "10+", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "drawing & dragging", share: "canvas-first", look: "developer panel" },
    { path: "assets/Tools/graphics-mlink.jpg", link: "https://mlink.alasu.works/", type: "GUI library", library: "Tweakpane", position: "middle-right", styling: "library default", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "buttons & presets", share: "balanced", look: "minimal" },
    { path: "assets/Tools/graphics-moirezify.jpg", link: "https://weird-web.studiodev.xyz/2025/transparency/", type: "native range", library: "no library", position: "top-right", styling: "hairline", tech: "plain HTML/JS", count: "4–9", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "minimal" },
    { path: "assets/Tools/graphics-noctalgia.jpg", link: "https://songdifei.github.io/NOCTALGIA/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "p5.js", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "buttons & presets", share: "balanced", look: "system default" },
    { path: "assets/Tools/graphics-pattern-generator.jpg", link: "https://tools.gubernat.org/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "buttons & presets", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/graphics-procedural-rectangles.jpg", link: "https://tool.yochita.com/", type: "native range", library: "no library", position: "bottom-left", styling: "restyled", tech: "plain HTML/JS", count: "1–3", precision: "slider + number", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "balanced", look: "app UI" },
    { path: "assets/Tools/graphics-uglyph.jpg", link: "https://uglyph.xyz", type: "native range", library: "no library", position: "top-left", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "sliders", share: "canvas-first", look: "playful" },
    { path: "assets/Tools/illustration-avocado-ibuprofen-paint.jpg", link: "https://nightphilosophy.github.io/avocado/", type: "native range", library: "no library", position: "bottom-left", styling: "browser default", tech: "plain HTML/JS", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "drawing & dragging", share: "balanced", look: "system default" },
    { path: "assets/Tools/illustration-coding-graphics.jpg", link: "https://coding-graphics.shinnjiwoong.com/", type: "native range", library: "no library", position: "bottom-center", styling: "restyled", tech: "plain HTML/JS", count: "4–9", precision: "slider only", panel: "pinned", controls: "form & layout", interaction: "drawing & dragging", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/illustration-glyph-drawing-club.jpg", link: "https://glyphdrawing.club/", type: "hidden", library: "hidden", position: "hidden", styling: "hidden", tech: "React", count: "hidden", precision: "number only", panel: "hidden", controls: "colour & tone", interaction: "drawing & dragging", share: "balanced", look: "system default" },
    { path: "assets/Tools/illustration-gradientor.jpg", link: "https://gradientor.afterimage.cc/", type: "native range", library: "no library", position: "top-left", styling: "restyled", tech: "plain HTML/JS", count: "1–3", precision: "slider + number", panel: "scrolls", controls: "form & layout", interaction: "buttons & presets", share: "balanced", look: "minimal" },
    { path: "assets/Tools/illustration-kalamos.jpg", link: "http://sinafakour.com/kalamos", type: "native range", library: "no library", position: "top-center", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "drawing & dragging", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/illustration-meccano.jpg", link: "https://giuseppelaezza.com/tools/meccano", type: "native range", library: "no library", position: "top-left", styling: "hairline", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "unlabelled", interaction: "sliders", share: "balanced", look: "playful" },
    { path: "assets/Tools/illustration-mutsuacen.jpg", link: "https://mutsuacen.com/", type: "hand-built", library: "no library", position: "hidden", styling: "hand-built", tech: "plain HTML/JS", count: "hidden", precision: "slider only", panel: "hidden", controls: "colour & tone", interaction: "drawing & dragging", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/illustration-redunddancy.jpg", link: "https://redunddancy.aistewho.com/", type: "native range", library: "no library", position: "top-left", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "drawing & dragging", share: "canvas-first", look: "system default" },
    { path: "assets/Tools/3d-boockup.jpg", link: "https://bookup.marco.land/", type: "hidden", library: "hidden", position: "hidden", styling: "hidden", tech: "Vue", count: "hidden", precision: "neither", panel: "hidden", controls: "no sliders", interaction: "uploading", share: "balanced", look: "app UI" },
    { path: "assets/Tools/3d-serpentine-plotter.jpg", link: "https://labs.jawharkodadi.com/serpentine/", type: "GUI library", library: "dat.GUI", position: "bottom-right", styling: "library default", tech: "p5.js", count: "4–9", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "balanced", look: "developer panel" },
    { path: "assets/Tools/3d-vases.jpg", link: "https://shelby.cool/vases/", type: "native range", library: "no library", position: "middle-left", styling: "browser default", tech: "p5.js", count: "10+", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "sliders", share: "balanced", look: "system default" },
    { path: "assets/Tools/motion-music-ascii-playground.jpg", link: "https://play.ertdfgcvb.xyz/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "code", share: "control-heavy", look: "developer panel" },
    { path: "assets/Tools/motion-music-hy5.jpg", link: "https://hy5live.teddavis.org", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "p5.js", count: "none", precision: "number only", panel: "no slider", controls: "no sliders", interaction: "code", share: "control-heavy", look: "developer panel" },
    { path: "assets/Tools/motion-music-motionstills.jpg", link: "https://overgrootoma.github.io/Accidental-Graphics/apps/MotionStills.html", type: "native range", library: "no library", position: "bottom-left", styling: "restyled", tech: "plain HTML/JS", count: "1–3", precision: "slider + number", panel: "scrolls", controls: "mixed", interaction: "uploading", share: "balanced", look: "minimal" },
    { path: "assets/Tools/image-bitmapper.jpg", link: "https://instrument-bitmapper.netlify.app/", type: "native range", library: "no library", position: "bottom-right", styling: "restyled", tech: "p5.js", count: "1–3", precision: "slider only", panel: "scrolls", controls: "form & layout", interaction: "uploading", share: "balanced", look: "app UI" },
    { path: "assets/Tools/image-collapse.jpg", link: "https://collapse.constraint.systems/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "neither", panel: "no slider", controls: "no sliders", interaction: "uploading", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/image-patternizify.jpg", link: "https://patternizify.studiodev.xyz/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "React", count: "none", precision: "number only", panel: "no slider", controls: "no sliders", interaction: "buttons & presets", share: "canvas-first", look: "minimal" },
    { path: "assets/Tools/image-rastergradient.jpg", link: "http://gr.noahhouriet.ch", type: "native range", library: "no library", position: "top-center", styling: "hairline", tech: "plain HTML/JS", count: "4–9", precision: "slider + number", panel: "scrolls", controls: "colour & tone", interaction: "buttons & presets", share: "balanced", look: "minimal" },
    { path: "assets/Tools/playground-per-l-mutare-ad-absurdum.jpg", link: "https://www.perlmutare.net/", type: "native range", library: "no library", position: "bottom-right", styling: "restyled", tech: "p5.js", count: "4–9", precision: "slider only", panel: "pinned", controls: "unlabelled", interaction: "sliders", share: "canvas-first", look: "playful" },
    { path: "assets/Tools/work-surroundings-check-poster-visibility.jpg", link: "https://graffik.de/design/tools/apparent_size_of_a_poster_in_the_distance/", type: "no slider", library: "no slider", position: "no slider", styling: "no slider", tech: "plain HTML/JS", count: "none", precision: "number only", panel: "no slider", controls: "no sliders", interaction: "typing", share: "balanced", look: "system default" }
];
let images = [];
let thumbnails = []; // Small copies of the images, drawn in the orbit and world for speed.
let currentLayout = []; // The layout computed for the current frame.
const imageSize = 100;
let activeImageIndex = -1; // -1 means no image is open in the lightbox.
let rotationAngle = 0; // The orbit's current angle, stored in radians.
let isSpinning = true;
const SPIN_RESUME_DELAY = 5000; // Milliseconds without touching "Spin" before the automatic spin restarts.
let lastSpinTouch = 0; // millis() when "Spin" was last used.
let sourceLink;
let sketchCanvas;
const gallery = document.getElementById("gallery"); // The section that holds the canvas and its controls.

// The canvas also visits the slide with the shapes, where it is a globe without controls (see setStage).
const galleryVisit = document.getElementById("gallery-visit");
const VISIT_SIZE = 800; // Width of the canvas there in the design. The images keep their size relative to it.
const VISIT_IMAGE_SHARE = 0.8; // Most of the lightbox's height that an opened image can take there. The rest is for its link.
const visitLightbox = new Lightbox();
const visitControls = {}; // The sliders below the globe there: size, tilt and spin.
let stage = gallery; // Where the canvas is at the moment.

// Layout modes: the key is used in code, the value is the button label.
const MODES = { orbit: "Orbit", mouse: "Mouse", world: "World", sort: "Sort" };
let mode = "world";
const modeButtons = {};
const modeControls = {};
let worldRadiusSlider;
let tiltSlider;
let mouseRadiusXIndicator; // In mouse mode these sliders only show the values; the mouse sets them.
let mouseRadiusYIndicator;
let hasMouseMoved = false; // Mouse mode waits for the first movement, since mouseX/mouseY start at 0.
const MOUSE_EASING = 0.12; // How quickly the mouse orbit catches up with the pointer (0–1).

// Sort mode groups the images by one of the slider findings stored in imageItems.
// The key is the field in imageItems, the value is the word shown in the controls.
const SORT_KEYS = {
    type: "type",
    library: "library",
    position: "position",
    styling: "styling",
    tech: "made with",
    count: "how many",
    precision: "precision",
    panel: "pinned",
    controls: "controls what",
    interaction: "interaction",
    share: "control share",
    look: "look"
};
let sortBy = "type";
const sortOptions = {};
let sortLabels = []; // Group labels of the current sort layout: { text, x, y }.
let sortLayoutCache = { key: "", layout: [], labels: [] };
let controlsPanel;
let drawTool; // The drawing tool has its own section, canvas and controls, see drawtool.js.
// Groupings with a natural order are shown in that order instead of biggest-first.
// Positions follow reading order, so they appear like a map of the screen.
const GROUP_ORDER = {
    position: ["top-left", "top-center", "top-right", "middle-left", "middle-right", "bottom-left", "bottom-center", "bottom-right", "below the fold", "hidden", "no slider"],
    count: ["1–3", "4–9", "10+", "hidden", "none"],
    share: ["canvas-first", "balanced", "control-heavy"]
};

// When the layout changes (new mode or new sorting), images glide from where they were.
const TRANSITION_DURATION = 700; // Milliseconds.
let transitionStart = -Infinity;
let transitionFrom = new Map(); // Image index -> where it was drawn when the transition began.

async function setup() {
    // The canvas comes first, so it is in place while the images are still loading.
    sketchCanvas = createCanvas(gallery.clientWidth, gallery.clientHeight);
    sketchCanvas.parent(gallery);
    setupDrawTool();

    // p5.js 2 returns a Promise for each image, so wait until all are loaded.
    images = await Promise.all(imageItems.map((item) => loadImage(item.path)));

    // Drawing dozens of full-size screenshots every frame is slow, so make small copies once.
    // They are sized for the largest an image can appear (the front of the globe) on high-density screens.
    const thumbnailWidth = ceil(imageSize * 1.5 * pixelDensity());
    thumbnails = images.map((img) => {
        const thumb = img.get();
        thumb.resize(min(thumbnailWidth, img.width), 0);
        return thumb;
    });

    sketchCanvas.elt.style.zIndex = "0";
    rectMode(CENTER);
    imageMode(CENTER);
    await document.fonts.load('700 15px "Inter"'); // The names of the groups are measured with it.
    textFont("Inter");
    textStyle(BOLD);

    // All controls live in one panel; each mode shows only its own sliders.
    const controls = createDiv().class("controls").parent(gallery);
    controlsPanel = controls;

    // Mode buttons switch between the layouts.
    const modeRow = new WordRow(controls);
    for (const name of Object.keys(MODES)) {
        modeButtons[name] = modeRow.addChoice(MODES[name], () => setMode(name));
    }
    const sliderGroup = createDiv().class("row-group").parent(controls);

    // Orbit: "Wide" sets the horizontal spread, "Tall" the vertical spread.
    modeControls.orbit = createDiv().parent(sliderGroup);
    radiusXSlider = new BoxSlider({ label: "Wide", min: 0, max: gallery.clientWidth / 2 - imageSize, value: gallery.clientWidth / 4 });
    radiusXSlider.parent(modeControls.orbit);

    radiusYSlider = new BoxSlider({ label: "Tall", min: 0, max: gallery.clientHeight / 2 - imageSize, value: gallery.clientHeight / 5 });
    radiusYSlider.parent(modeControls.orbit);

    // Mouse: the same sliders, but they follow the pointer's distance from the center.
    modeControls.mouse = createDiv().parent(sliderGroup);
    mouseRadiusXIndicator = new BoxSlider({ label: "Wide", min: 0, max: gallery.clientWidth / 2 - imageSize / 2, value: gallery.clientWidth / 4, interactive: false });
    mouseRadiusXIndicator.parent(modeControls.mouse);

    mouseRadiusYIndicator = new BoxSlider({ label: "Tall", min: 0, max: gallery.clientHeight / 2 - imageSize / 2, value: gallery.clientHeight / 5, interactive: false });
    mouseRadiusYIndicator.parent(modeControls.mouse);

    // World: "Big" sets the globe's size, "Tilt" how far it leans towards the viewer.
    modeControls.world = createDiv().parent(sliderGroup);
    worldRadiusSlider = new BoxSlider({ label: "Big", min: 80, max: max(100, min(gallery.clientWidth, gallery.clientHeight) / 2 - imageSize / 2), value: min(gallery.clientWidth, gallery.clientHeight) * 0.32 });
    worldRadiusSlider.parent(modeControls.world);

    tiltSlider = new BoxSlider({ label: "Tilt", min: -90, max: 90, value: 15 });
    tiltSlider.parent(modeControls.world);

    // Sort: pick which slider finding to group by. The active word lights up.
    modeControls.sort = createDiv().parent(sliderGroup);
    let sortRow;
    Object.keys(SORT_KEYS).forEach((key, i) => {
        if (i % 2 === 0) {
            sortRow = new WordRow(modeControls.sort); // Two words per row.
        }
        sortOptions[key] = sortRow.addChoice(SORT_KEYS[key], () => setSortBy(key));
    });
    setSortBy(sortBy);

    // "Spin" is shared by all modes and takes over from the automatic spin when used.
    rotationSlider = new BoxSlider({ label: "Spin", min: 0, max: 360, value: 0 });
    rotationSlider.parent(sliderGroup);
    rotationSlider.input(() => spinTo(rotationSlider.value()));
    setupVisitControls();

    setMode(mode);

    sourceLink = createA("", "Open original source", "_blank").class("pill source-link").parent(gallery);
    sourceLink.attribute("rel", "noopener noreferrer");
    sourceLink.elt.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const sourceTab = window.open("about:blank", "_blank");
        if (sourceTab) {
            sourceTab.opener = null;
            sourceTab.location.href = sourceLink.elt.href;
        } else {
            window.location.assign(sourceLink.elt.href);
        }
    });
    sketchCanvas.elt.addEventListener("click", (event) => {
        const imageIndex = stage === galleryVisit ? getImageAtPosition(event.offsetX, event.offsetY) : -1;
        if (imageIndex >= 0) {
            openVisitLightbox(imageIndex);
        }
    });
    fitCanvas();
    sourceLink.hide();

    // Only animate while the gallery can be seen.
    for (const place of [gallery, galleryVisit]) {
        whenOnScreen(place, () => {
            setStage(place);
            loop();
        }, () => {
            if (stage === place) {
                noLoop();
            }
        });
    }
}

function setStage(place) {
    // Moves the canvas to the place that has come into view. The two are never visible together.
    if (stage !== place) {
        closeLightbox();
        stage = place;
        sketchCanvas.parent(stage);
        transitionFrom = new Map(); // Nothing glides from one place to the other.
    }
    fitCanvas();
}

function fitCanvas() {
    const { clientWidth, clientHeight } = stage;
    if (clientWidth > 0 && (clientWidth !== width || clientHeight !== height)) { // 0 = not shown at the moment.
        resizeCanvas(clientWidth, clientHeight);
    }
    sourceLink?.position(width / 2, height - 104);
}

function spinTo(angle) {
    isSpinning = false;
    lastSpinTouch = millis();
    rotationAngle = radians(angle);
}

function setupVisitControls() {
    // On the slide the globe has its sliders below it, without their names.
    const controls = createDiv().class("visit-controls").parent(galleryVisit.parentElement);
    const addSlider = (options) => new BoxSlider(options).parent(controls);
    // The size is a share of the canvas. At the largest one, no image is cut off at its edges.
    visitControls.size = addSlider({ label: "Big", min: 0.1, max: 0.39, value: 0.32 });
    visitControls.tilt = addSlider({ label: "Tilt", min: -90, max: 90, value: 15 });
    visitControls.spin = addSlider({ label: "Spin", min: 0, max: 360, value: 0 });
    visitControls.spin.input(() => spinTo(visitControls.spin.value()));
}

function getMode() {
    return stage === galleryVisit ? "world" : mode;
}

function getGlobe() {
    // The slide and the gallery have their own controls.
    if (stage === galleryVisit) {
        const size = min(width, height);
        return { radius: size * visitControls.size.value(), tilt: visitControls.tilt.value(), imageSize: imageSize * size / VISIT_SIZE };
    }
    return { radius: worldRadiusSlider.value(), tilt: tiltSlider.value(), imageSize };
}

function setupDrawTool() {
    // Draw: the 128kb sketches as a tool, in the section below the gallery.
    const section = document.getElementById("draw");
    const controls = createDiv().class("controls").parent(section);
    drawTool = createDrawTool(createDiv().parent(controls), section);
    whenOnScreen(section, drawTool.show, drawTool.hide);
}

function whenOnScreen(element, onEnter, onLeave) {
    new IntersectionObserver((entries) => {
        entries.at(-1).isIntersecting ? onEnter() : onLeave();
    }, { rootMargin: "-2px" }).observe(element); // Sections that only touch the window's edge do not count.
}

// A row of words, stretched until its letters fill the full width of the control panel.
class WordRow {
    constructor(parent) {
        this.element = createDiv().class("word-row");
        this.words = createDiv().parent(this.element);
        if (parent) {
            this.element.parent(parent);
        }
        // Also runs when the row gets shown for the first time and when the font has loaded.
        const observer = new ResizeObserver(() => this.fit());
        observer.observe(this.element.elt);
        observer.observe(this.words.elt);
    }

    addChoice(label, onChoose) {
        return createButton(label).parent(this.words).mousePressed(onChoose);
    }

    fit() {
        const { elt } = this.words;
        const text = elt.textContent.toUpperCase();
        if (elt.offsetWidth === 0 || !text) {
            return;
        }
        // Letters have a little space on both sides. Without it, all rows begin and end at exactly the same place.
        const unit = parseFloat(getComputedStyle(elt).fontSize) / 100;
        quotePen.font = '700 100px "Inter"';
        const before = -quotePen.measureText(text[0]).actualBoundingBoxLeft * unit;
        const last = quotePen.measureText(text.at(-1));
        const after = (last.width - last.actualBoundingBoxRight) * unit;
        const stretch = this.element.elt.clientWidth / (elt.offsetWidth - before - after);
        elt.style.transform = `scaleX(${stretch}) translateX(${-before}px)`;
    }
}

// A slider: a frame with a square to drag, see .box-slider in style.css.
class BoxSlider {
    constructor({ label, min, max, value, interactive = true }) {
        this.callbacks = [];
        this.element = createDiv().class("box-slider");
        const row = createElement("label").parent(this.element);
        createSpan(label).parent(row);
        this.slider = createSlider(min, max, value, 0).parent(row).elt; // 0 = no steps.
        this.slider.title = label;
        this.slider.setAttribute("aria-label", label);
        this.slider.disabled = !interactive; // Then it only shows a value that is set elsewhere.
        this.currentValue = value;

        this.slider.addEventListener("input", () => {
            this.currentValue = this.slider.valueAsNumber;
        });
        // Taking hold of the slider and letting go of it count as using it, too.
        for (const type of ["pointerdown", "input", "change"]) {
            this.slider.addEventListener(type, () => this.callbacks.forEach((callback) => callback()));
        }
    }

    get isDragging() {
        return this.slider.matches(":active");
    }

    get max() {
        return Number(this.slider.max);
    }

    setLimits({ min, max }) {
        this.slider.min = min;
        this.slider.max = max;
    }

    value(newValue) {
        if (newValue === undefined) {
            return this.currentValue;
        }
        // Setting a value from code does not fire input callbacks.
        this.currentValue = newValue;
        this.slider.value = newValue;
        return this;
    }

    input(callback) {
        this.callbacks.push(callback);
        return this;
    }

    parent(parentElement) {
        this.element.parent(parentElement);
        return this;
    }
}

function windowResized() {
    // Keep the canvas matched to the place it is in.
    fitCanvas();
    if (drawTool) {
        drawTool.layout();
    }
}

function draw() {
    if (stage === galleryVisit) {
        clear(); // On the slide its green shows through.
    } else {
        background(0);
    }
    stroke(0);

    // Restart the automatic spin once "Spin" has been left alone long enough.
    if (!isSpinning && !rotationSlider.isDragging && !visitControls.spin.isDragging && millis() - lastSpinTouch > SPIN_RESUME_DELAY) {
        isSpinning = true;
    }

    if (isSpinning && !visitLightbox.isOpen) { // The globe stands still behind an open image.
        // Use elapsed time so spin speed stays steady across different frame rates.
        // It is capped, so the images do not jump after the gallery was off screen.
        rotationAngle = (rotationAngle + radians(30) * min(deltaTime, 100) / 1000) % TWO_PI;
        // Show the current angle on the slider while it spins.
        rotationSlider.value(degrees(rotationAngle));
        visitControls.spin.value(degrees(rotationAngle));
    }

    if (getMode() === "world") {
        drawGlobeOutline();
    }

    if (getMode() === "mouse") {
        updateMouseOrbit();
    }

    // The layout is already sorted back to front, so nearer images cover farther ones.
    currentLayout = applyTransition(getLayout());
    noStroke();
    currentLayout.forEach(drawItem);
    if (isRingMode()) {
        closeRingSeam();
    }

    if (getMode() === "sort") {
        drawSortLabels();
    }

    // Draw the enlarged image over the orbit when one has been clicked.
    if (activeImageIndex >= 0) {
        drawLightbox(images[activeImageIndex]);
    }

    // Use a pointer cursor only when hovering over an image that can be opened.
    cursor(activeImageIndex < 0 && getImageAtPosition(mouseX, mouseY) >= 0 ? (stage === galleryVisit ? "zoom-in" : HAND) : ARROW);
}

function drawItem(item) {
    image(thumbnails[item.index], item.x, item.y, item.width, item.height);
    // Darken far images with a translucent black box; much faster than tint().
    if (item.brightness < 255) {
        fill(0, 255 - item.brightness);
        rect(item.x, item.y, item.width, item.height);
    }
}

function isRingMode() {
    return getMode() === "orbit" || getMode() === "mouse";
}

function getSeamLength() {
    // How many images on each side of the ring's start take part in closing the seam.
    return floor(currentLayout.length / 4);
}

function closeRingSeam() {
    // On the ring every image covers the one before it, but the last image is painted on top of the first.
    // Repaint the first images, only where the last ones are, so the overlap continues all the way round.
    const seamLength = getSeamLength();
    if (seamLength === 0) {
        return;
    }
    const context = drawingContext;
    context.save();
    context.beginPath();
    for (const item of currentLayout.slice(-seamLength)) {
        // One extra pixel on each side avoids a faint line along the clipped edges.
        context.rect(item.x - item.width / 2 - 1, item.y - item.height / 2 - 1, item.width + 2, item.height + 2);
    }
    context.clip();
    currentLayout.slice(0, seamLength).forEach(drawItem);
    context.restore();
}

function getOrbitPosition(index, count, radiusX, radiusY) {
    // Divide a full turn evenly, then offset each point from the canvas center.
    const angle = TWO_PI * index / count + rotationAngle;
    return {
        x: width / 2 + cos(angle) * radiusX,
        y: height / 2 + sin(angle) * radiusY
    };
}

function updateMouseOrbit() {
    // Ease the orbit's radii towards the pointer's horizontal and vertical distance from the center.
    // Hold still while the lightbox is open, or before the mouse has moved at all.
    if (!hasMouseMoved || activeImageIndex >= 0) {
        return;
    }
    const targetX = constrain(abs(mouseX - width / 2), 0, mouseRadiusXIndicator.max);
    const targetY = constrain(abs(mouseY - height / 2), 0, mouseRadiusYIndicator.max);
    const currentX = mouseRadiusXIndicator.value();
    const currentY = mouseRadiusYIndicator.value();
    mouseRadiusXIndicator.value(currentX + (targetX - currentX) * MOUSE_EASING);
    mouseRadiusYIndicator.value(currentY + (targetY - currentY) * MOUSE_EASING);
}

function mouseMoved() {
    hasMouseMoved = true;
}

function mouseDragged() {
    hasMouseMoved = true;
}

function getLayout() {
    // Returns where to draw each image in the current mode, ordered back to front.
    if (getMode() === "world") {
        return getWorldLayout();
    }
    if (getMode() === "mouse") {
        return getOrbitLayout(mouseRadiusXIndicator.value(), mouseRadiusYIndicator.value());
    }
    if (getMode() === "sort") {
        return getSortLayout();
    }
    return getOrbitLayout(radiusXSlider.value(), radiusYSlider.value());
}

function getOrbitLayout(radiusX, radiusY) {
    // Every image sits on the flat ring at full size and brightness.
    return images.map((img, i) => {
        const { x, y } = getOrbitPosition(i, images.length, radiusX, radiusY);
        const size = fitImage(img, imageSize, imageSize);
        return { index: i, x, y, width: size.width, height: size.height, brightness: 255 };
    });
}

function getWorldLayout() {
    // Spread the images evenly over a sphere, spin it, tilt it, then project it in perspective.
    const count = images.length;
    const globe = getGlobe();
    const radius = globe.radius;
    const tilt = radians(globe.tilt);
    const cameraDistance = radius * 3; // How far the viewer is from the globe's center.
    const goldenAngle = PI * (3 - sqrt(5));
    const layout = [];

    for (let i = 0; i < count; i++) {
        // Fibonacci sphere: evenly spaced points from the north to the south pole.
        const unitY = count > 1 ? 1 - 2 * (i + 0.5) / count : 0;
        const ring = sqrt(1 - unitY * unitY);
        const theta = goldenAngle * i;
        let px = cos(theta) * ring;
        let py = unitY;
        let pz = sin(theta) * ring;

        // Revolve around the vertical axis.
        const cosR = cos(rotationAngle);
        const sinR = sin(rotationAngle);
        [px, pz] = [px * cosR + pz * sinR, -px * sinR + pz * cosR];

        // Tilt the axis towards or away from the viewer.
        const cosT = cos(tilt);
        const sinT = sin(tilt);
        [py, pz] = [py * cosT - pz * sinT, py * sinT + pz * cosT];

        // Perspective: points nearer the viewer (larger z) appear bigger.
        const perspective = cameraDistance / (cameraDistance - pz * radius);
        const size = fitImage(images[i], globe.imageSize * perspective, globe.imageSize * perspective);

        layout.push({
            index: i,
            x: width / 2 + px * radius * perspective,
            y: height / 2 - py * radius * perspective,
            width: size.width,
            height: size.height,
            depth: pz,
            // Images on the far side of the globe fade into the dark.
            brightness: map(pz, -1, 1, 50, 255)
        });
    }

    return layout.sort((a, b) => a.depth - b.depth);
}

function drawGlobeOutline() {
    // A faint circle hints at the globe's surface.
    noFill();
    stroke(255, 40);
    strokeWeight(1);
    circle(width / 2, height / 2, getGlobe().radius * 2);
    stroke(0);
}

function getSortGroups() {
    // Collect the images into groups by the chosen finding, biggest group first.
    const groups = new Map();
    imageItems.forEach((item, i) => {
        const name = item[sortBy] || "unknown";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(i);
    });
    const rank = (name) => {
        if (GROUP_ORDER[sortBy]) return GROUP_ORDER[sortBy].indexOf(name);
        // Groups meaning "nothing to show" always come last, everything else by size.
        if (["no slider", "no sliders", "none", "neither"].includes(name)) return 1e6;
        if (name === "hidden" || name === "unlabelled") return 1e5;
        return -groups.get(name).length;
    };
    return [...groups.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
}

function getSortLayout() {
    // The free area: right of the control panel, or below it on narrow screens.
    // Measured from the gallery's corner, because the gallery moves when the page scrolls.
    const panelBox = controlsPanel.elt.getBoundingClientRect();
    const galleryBox = gallery.getBoundingClientRect();
    const panel = { right: panelBox.right - galleryBox.left, bottom: panelBox.bottom - galleryBox.top };
    const margin = 40;
    let left = panel.right + margin;
    let top = margin;
    if (width - left < 400) {
        left = margin;
        top = panel.bottom + margin / 2;
    }
    const right = width - margin;
    const bottom = height - margin;

    // Recompute only when something that affects the layout changed.
    const cacheKey = [sortBy, left, top, right, bottom].join("|");
    if (sortLayoutCache.key === cacheKey) {
        sortLabels = sortLayoutCache.labels;
        return sortLayoutCache.layout;
    }

    const groups = getSortGroups();
    // Measure the labels in the font they are drawn with, so a group is never narrower than its name.
    textSize(13);
    const labelText = new Map(groups.map(([name, indices]) => [name, `${name.toUpperCase()}  ${indices.length}`]));
    const labelWidth = new Map(groups.map(([name]) => [name, textWidth(labelText.get(name))]));
    const labelHeight = 26;
    const blockGapX = 36;
    const blockGapY = 30;

    // Try big cells first and shrink until every group fits on screen (shelf packing).
    for (let cell = 150; cell >= 20; cell -= 4) {
        const cellW = cell;
        const cellH = cell * 0.625; // The screenshots are 16:10.
        const gap = max(3, cell * 0.08);
        const layout = [];
        const labels = [];
        let x = left;
        let y = top;
        let shelfHeight = 0;
        let fits = true;

        for (const [name, indices] of groups) {
            // Make each group a roughly square block of thumbnails.
            const cols = min(indices.length, max(1, Math.ceil(Math.sqrt(indices.length * 1.6))));
            const rows = Math.ceil(indices.length / cols);
            const blockW = max(cols * cellW + (cols - 1) * gap, labelWidth.get(name));
            const blockH = labelHeight + rows * cellH + (rows - 1) * gap;

            if (x > left && x + blockW > right) {
                x = left;
                y += shelfHeight + blockGapY;
                shelfHeight = 0;
            }
            if (x + blockW > right || y + blockH > bottom) {
                fits = false;
                break;
            }

            labels.push({ text: labelText.get(name), x, y });
            indices.forEach((index, k) => {
                const size = fitImage(images[index], cellW, cellH);
                layout.push({
                    index,
                    x: x + (k % cols) * (cellW + gap) + cellW / 2,
                    y: y + labelHeight + Math.floor(k / cols) * (cellH + gap) + cellH / 2,
                    width: size.width,
                    height: size.height,
                    brightness: 255
                });
            });

            x += blockW + blockGapX;
            shelfHeight = max(shelfHeight, blockH);
        }

        if (fits || cell - 4 < 20) {
            sortLayoutCache = { key: cacheKey, layout, labels };
            sortLabels = labels;
            return layout;
        }
    }
}

function drawSortLabels() {
    // Group names fade in together with the images gliding into place.
    const progress = constrain((millis() - transitionStart) / TRANSITION_DURATION, 0, 1);
    noStroke();
    fill(255, 255 * progress);
    textAlign(LEFT, TOP);
    textSize(13);
    for (const label of sortLabels) {
        text(label.text, label.x, label.y);
    }
}

function setSortBy(key) {
    // Regroup the images and highlight the chosen word.
    sortBy = key;
    for (const name of Object.keys(sortOptions)) {
        sortOptions[name].elt.classList.toggle("marked", name === key);
    }
    startTransition();
}

function startTransition() {
    // Remember where every image is right now, so it can glide to its new place.
    transitionFrom = new Map(currentLayout.map((item) => [item.index, item]));
    transitionStart = millis();
}

function applyTransition(target) {
    // Blend from the remembered positions to the new layout with an ease-in-out curve.
    const t = constrain((millis() - transitionStart) / TRANSITION_DURATION, 0, 1);
    if (t >= 1 || transitionFrom.size === 0) {
        return target;
    }
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return target.map((item) => {
        const from = transitionFrom.get(item.index) || item;
        return {
            ...item,
            x: lerp(from.x, item.x, ease),
            y: lerp(from.y, item.y, ease),
            width: lerp(from.width, item.width, ease),
            height: lerp(from.height, item.height, ease),
            brightness: lerp(from.brightness, item.brightness, ease)
        };
    });
}

function setMode(newMode) {
    // Switch layouts, show only the matching sliders and highlight the active button.
    mode = newMode;
    startTransition();
    // Rotation has no meaning in the sorted grid, so "Spin" is hidden there.
    if (rotationSlider) {
        mode === "sort" ? rotationSlider.element.hide() : rotationSlider.element.show();
    }
    for (const name of Object.keys(MODES)) {
        if (name === mode) {
            modeControls[name].show();
            modeButtons[name].addClass("marked");
        } else {
            modeControls[name].hide();
            modeButtons[name].removeClass("marked");
        }
    }
}

function fitImage(img, maxWidth, maxHeight) {
    // Scale to fit the box without stretching the image's proportions.
    const scale = min(maxWidth / img.width, maxHeight / img.height);
    return { width: img.width * scale, height: img.height * scale };
}

function drawLightbox(img) {
    // Dim the canvas, then center the selected image at a larger size.
    noStroke();
    fill(0, 180);
    rect(width / 2, height / 2, width, height);

    const size = fitImage(img, max(1, width - 120), max(1, height - 280));
    image(img, width / 2, height / 2, size.width, size.height);

    fill(255);
    textAlign(CENTER, CENTER);
    textSize(15);
    text("Click the background or press Esc to close", width / 2, height - 36);
}

function openVisitLightbox(index) {
    // On the slide, an image opens in the same lightbox as the quotes of the magnifier (page.js).
    // Its link is stretched over the space that is left below the image, like the titles.
    // It opens over the middle of the globe, so it can only grow until it almost reaches the nearest edge of the window.
    const frame = Math.round(clamp(window.innerWidth * 6 / 1440, 3, 10)); // Width of the green frame, like the lines of the shapes.
    const space = Math.round(clamp(window.innerWidth * 14 / 1440, 8, 24)); // Around the words of the link.
    const center = getVisitCenter();
    const margin = (1 - LIGHTBOX.size) / 2 * Math.min(window.innerWidth, window.innerHeight);
    const boxWidth = 2 * (Math.min(center.x, document.documentElement.clientWidth - center.x) - margin);
    const boxHeight = 2 * (Math.min(center.y, window.innerHeight - center.y) - margin);
    const fitted = fitImage(images[index], boxWidth - 2 * frame, boxHeight * VISIT_IMAGE_SHARE - 2 * frame);
    const size = { width: Math.round(fitted.width), height: Math.round(fitted.height) }; // Whole pixels keep the frame even.

    const picture = document.createElement("canvas");
    picture.width = Math.round(size.width * pixelDensity());
    picture.height = Math.round(size.height * pixelDensity());
    picture.style.width = `${size.width}px`;
    picture.style.height = `${size.height}px`;
    const pen = picture.getContext("2d");
    pen.imageSmoothingQuality = "high";
    pen.drawImage(images[index].canvas, 0, 0, picture.width, picture.height);

    const link = document.createElement("a");
    link.href = imageItems[index].link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.ariaLabel = link.textContent = "Open original source";
    link.style.height = `${Math.round(min(boxHeight - 3 * frame - size.height, size.height))}px`; // Never higher than the image.

    const content = document.createElement("div");
    content.className = "lightbox-tool";
    content.style.setProperty("--frame", `${frame}px`);
    content.style.setProperty("--space", `${space}px`);
    content.style.width = `${size.width}px`; // Otherwise the unstretched link would make it wider.
    content.append(picture, link);
    visitLightbox.open(content, "Enlarged tool", () => {
        const box = sketchCanvas.elt.getBoundingClientRect(); // Squashed while the page scrolls.
        const item = currentLayout.find((one) => one.index === index);
        const sx = box.width / width;
        const sy = box.height / height;
        return { x: box.left + (item.x - item.width / 2) * sx, y: box.top + (item.y - item.height / 2) * sy,
            width: item.width * sx, height: item.height * sy };
    }, center);
    fitTitle(link);
}

function getVisitCenter() {
    // The middle of the globe in the window, as soon as its slide fills the window.
    const box = sketchCanvas.elt.getBoundingClientRect();
    const slide = galleryVisit.closest(".slide").getBoundingClientRect();
    const squash = box.height / height; // While the page scrolls, the slide is flatter.
    return { x: box.left + box.width / 2, y: (box.top - slide.top) / squash + height / 2 };
}

function getImageAtPosition(x, y) {
    // The last match in drawing order is the image on top, so that is the one that gets clicked.
    const isHit = (item) => abs(x - item.x) <= item.width / 2 && abs(y - item.y) <= item.height / 2;
    let hit = currentLayout.findLast(isHit);

    // Where the ring closes, the first images lie on top of the last ones (see closeRingSeam).
    const seamLength = getSeamLength();
    if (hit && isRingMode() && currentLayout.slice(-seamLength).some(isHit)) {
        hit = currentLayout.slice(0, seamLength).findLast(isHit) || hit;
    }

    return hit ? hit.index : -1;
}

function mousePressed(event) {
    if (stage === galleryVisit) {
        return; // There, images open with a click, so that fingers can scroll over them. See setup.
    }

    // Let the source link handle its click without closing the lightbox.
    if (sourceLink && event && sourceLink.elt.contains(event.target)) {
        return;
    }

    // Ignore clicks on the control panel (mode buttons, sliders); only canvas clicks pick images.
    if (event && event.target !== sketchCanvas.elt) {
        return;
    }

    // A click closes an open lightbox; otherwise, open the clicked image.
    if (activeImageIndex >= 0) {
        closeLightbox();
        return false;
    }

    const imageIndex = getImageAtPosition(mouseX, mouseY);
    if (imageIndex >= 0) {
        // Show a source link for this image inside the lightbox.
        activeImageIndex = imageIndex;
        sourceLink.attribute("href", imageItems[imageIndex].link);
        sourceLink.show();
        sketchCanvas.elt.style.zIndex = "100";
        gallery.scrollIntoView({ behavior: "smooth" }); // It may only be partly scrolled into view.
        return false;
    }
}

function closeLightbox() {
    activeImageIndex = -1;
    sourceLink.hide();
    sketchCanvas.elt.style.zIndex = "0";
}

function keyPressed() {
    // Escape closes the lightbox without affecting the orbit.
    if (key === ESCAPE && activeImageIndex >= 0) {
        closeLightbox();
        return false;
    }
}
