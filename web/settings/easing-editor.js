// @ts-check
// The animation curve editor: a draggable cubic Bézier graph and a demo dot.
import { t } from "./i18n.js";
import { clampEasingPoints, easingFields } from "./presets.js";

/** @param {import("./types.js").Page} page */
export function createEasingEditor(page) {
    const { view, field, boundedNumber } = page;
    /** @type {Animation | undefined} */
    let easingDemo;

    /* ===== Animation curve ===== */

    function easingPoints() {
        return clampEasingPoints(easingFields.map((id) => Number.parseFloat(field(id).value)));
    }

    /** @param {readonly unknown[]} points */
    function setEasingPoints(points) {
        clampEasingPoints(points).forEach((value, index) => {
            field(easingFields[index]).value = String(Math.round(value * 100) / 100);
        });
    }

    function easingCss() {
        return `cubic-bezier(${easingPoints().map((value) => Math.round(value * 1000) / 1000).join(", ")})`;
    }

    // The graph maps time (x) and progress (y) from 0–1 onto 0–200 SVG units,
    // growing vertically when a handle overshoots.
    function renderEasingEditor() {
        const [x1, y1, x2, y2] = easingPoints();
        /** @type {SVGSVGElement} */
        const svg = field("TransitionEasingGraph");
        const top = Math.max(1, y1, y2);
        const bottom = Math.min(0, y1, y2);
        svg.setAttribute("viewBox", `-12 ${(1 - top) * 200 - 12} 224 ${(top - bottom) * 200 + 24}`);
        /** @param {number} value */
        const round = (value) => Math.round(value * 100) / 100;
        /**
         * @param {number} x
         * @param {number} y
         */
        const point = (x, y) => [round(x * 200), round((1 - y) * 200)];
        const [h1x, h1y] = point(x1, y1);
        const [h2x, h2y] = point(x2, y2);
        // The graph's markup has the curve, both arms and both handles.
        /** @type {Element} */ (svg.querySelector(".editorsChoiceEasingCurve")).setAttribute("d", `M0 200 C${h1x} ${h1y} ${h2x} ${h2y} 200 0`);
        for (const [arm, [x, y], [ax, ay]] of /** @type {Array<[number, number[], number[]]>} */ ([[1, [0, 200], [h1x, h1y]], [2, [200, 0], [h2x, h2y]]])) {
            const line = /** @type {Element} */ (svg.querySelector(`[data-arm="${arm}"]`));
            line.setAttribute("x1", String(x));
            line.setAttribute("y1", String(y));
            line.setAttribute("x2", String(ax));
            line.setAttribute("y2", String(ay));
        }
        for (const [handle, x, y, cx, cy] of /** @type {Array<[string, number, number, number, number]>} */ ([["1", x1, y1, h1x, h1y], ["2", x2, y2, h2x, h2y]])) {
            const circle = /** @type {Element} */ (svg.querySelector(`[data-handle="${handle}"]`));
            circle.setAttribute("cx", String(cx));
            circle.setAttribute("cy", String(cy));
            circle.setAttribute("aria-valuetext", `${t("time %s", x)}, ${t("progress %s", y)}`);
        }
        field("TransitionEasingValue").textContent = easingCss();
    }

    function playEasingDemo() {
        easingDemo?.cancel();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        easingDemo = /** @type {Element} */ (view.querySelector(".editorsChoiceEasingDemo span")).animate(
            [{ left: "-0.5rem" }, { left: "calc(100% - 0.5rem)" }],
            { duration: boundedNumber("TransitionDurationMs", 0, 0, 3000) || 650, easing: easingCss(), fill: "forwards" });
    }

    // Runs when the page is hidden.
    function cancelEasingDemo() {
        easingDemo?.cancel();
    }

    /**
     * Editing a template's curve turns it into a custom curve.
     * @param {number[]} [points]
     */
    function customizeEasing(points) {
        if (points) setEasingPoints(points);
        field("TransitionEasing").value = "custom";
        page.updateConditionalVisibility();
    }

    /**
     * @param {string | undefined} handle "1" or "2"
     * @param {number} x
     * @param {number} y
     */
    function moveEasingHandle(handle, x, y) {
        const points = easingPoints();
        const offset = handle === "1" ? 0 : 2;
        points[offset] = x;
        points[offset + 1] = y;
        customizeEasing(points);
    }

    /**
     * @param {PointerEvent} event
     * @returns {[number, number] | null}
     */
    function easingPointFromEvent(event) {
        /** @type {SVGSVGElement} */
        const graph = field("TransitionEasingGraph");
        const matrix = graph.getScreenCTM();
        if (!matrix) return null;
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        return [point.x / 200, 1 - point.y / 200];
    }

    /** @param {SVGElement} circle */
    function bindEasingHandle(circle) {
        const handle = circle.dataset.handle;
        circle.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            circle.setPointerCapture(event.pointerId);
            circle.classList.add("is-dragging");
            circle.focus();
        });
        circle.addEventListener("pointermove", (event) => {
            if (!circle.hasPointerCapture(event.pointerId)) return;
            const point = easingPointFromEvent(event);
            if (point) moveEasingHandle(handle, ...point);
        });
        /** @param {PointerEvent} event */
        const release = (event) => {
            if (!circle.hasPointerCapture(event.pointerId)) return;
            circle.releasePointerCapture(event.pointerId);
            circle.classList.remove("is-dragging");
            playEasingDemo();
        };
        circle.addEventListener("pointerup", release);
        circle.addEventListener("pointercancel", release);
        circle.addEventListener("keydown", (event) => {
            const step = event.shiftKey ? 0.1 : 0.01;
            const [dx, dy] = /** @type {Record<string, number[]>} */ ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] })[event.key] || [];
            if (dx === undefined) return;
            event.preventDefault();
            const points = easingPoints();
            const offset = handle === "1" ? 0 : 2;
            moveEasingHandle(handle, points[offset] + dx, points[offset + 1] + dy);
        });
    }

    return { easingPoints, setEasingPoints, easingCss, renderEasingEditor, playEasingDemo, cancelEasingDemo, customizeEasing, bindEasingHandle };
}
