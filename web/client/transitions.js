// @ts-check
// Slide transition effects other than Splide's own loop and fade.

// Fade layout supplies stacked, accessible slides; this component controls the
// animation and tells Splide when it finishes so navigation cannot overlap it.
export const bannerTransitionEffects = ["loop", "fade", "zoom", "wipe", "parallax", "dip", "stagger", "iris", "instant"];

/**
 * A Splide transition component that runs one of the effects above.
 * @param {string} effect
 * @returns {SplideComponentFactory}
 */
export function bannerTransition(effect) {
    return (slider, components) => {
        let previous = slider.index;
        let direction = 1;
        /** @type {Animation[]} */
        let animations = [];
        /** @type {HTMLElement | undefined} */
        let outgoing;
        /** @type {HTMLElement | undefined} */
        let incoming;
        let generation = 0;
        function cancel() {
            generation++;
            animations.forEach((animation) => animation.cancel());
            animations = [];
            outgoing?.classList.remove("editorsChoiceTransitionOutgoing");
            outgoing?.style.removeProperty("z-index");
            incoming?.style.removeProperty("z-index");
        }
        function init() {
            components.Slides.forEach((slide) => slide.style("transform", `translateX(-${100 * slide.index}%)`));
        }
        /**
         * @param {number} index
         * @param {number} previousIndex
         * @param {number} destinationIndex
         */
        function captureDirection(index, previousIndex, destinationIndex) {
            let delta = (destinationIndex === previousIndex ? index : destinationIndex) - previousIndex;
            // Fade mode reports a wrapped index rather than an out-of-range
            // destination. Choose the shortest route so last → first remains
            // forward and first → last remains backward.
            if (delta > slider.length / 2) delta -= slider.length;
            if (delta < -slider.length / 2) delta += slider.length;
            direction = delta >= 0 ? 1 : -1;
        }
        return {
            mount() {
                slider.on("mounted refresh", init);
                slider.on("move", captureDirection);
            },
            /**
             * @param {number} index
             * @param {() => void} done
             */
            start(index, done) {
                cancel();
                incoming = components.Slides.getAt(index)?.slide;
                outgoing = components.Slides.getAt(previous)?.slide;
                const previousIndex = previous;
                previous = index;
                // Kept until the next move so the text reveal continues once the slide is active.
                slider.root.querySelectorAll(".editorsChoiceTransitionIncoming")
                    .forEach((slide) => slide.classList.remove("editorsChoiceTransitionIncoming"));
                const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : slider.options.speed;
                if (!incoming || !outgoing || incoming === outgoing || !duration || effect === "instant" || !incoming.animate) {
                    done();
                    return;
                }
                const run = generation;
                incoming.style.zIndex = "2";
                outgoing.style.zIndex = "1";
                outgoing.classList.add("editorsChoiceTransitionOutgoing");
                incoming.classList.add("editorsChoiceTransitionIncoming");
                const { animations: started, revealDelay } = bannerTransitionAnimations(effect, {
                    incoming, outgoing, direction, duration, easing: slider.options.easing,
                    incomingPosition: `translateX(-${100 * index}%)`,
                    outgoingPosition: `translateX(-${100 * previousIndex}%)`,
                });
                animations = started;
                // Delays the incoming slide's text reveal until the effect has shown it.
                incoming.style.setProperty("--ec-reveal-delay", `${Math.round(revealDelay)}ms`);
                outgoing.style.removeProperty("--ec-reveal-delay");
                Promise.all(animations.map((animation) => animation.finished)).then(() => {
                    if (run !== generation) return;
                    cancel();
                    done();
                }).catch(() => { /* Cancellation is handled by Splide's move lifecycle. */ });
            },
            cancel,
            destroy: cancel,
        };
    };
}

// Keyframes for the effects that animate slides directly. Slides share one
// position in Splide's fade layout; the incoming slide is drawn on top. Splide
// keeps a slide transparent until it becomes active after the move, so every
// effect sets the incoming slide's opacity itself.
/**
 * @param {string} effect
 * @param {object} move
 * @param {HTMLElement} move.incoming
 * @param {HTMLElement} move.outgoing
 * @param {number} move.direction 1 forward, -1 backward.
 * @param {number} move.duration Milliseconds.
 * @param {string} move.easing
 * @param {string} move.incomingPosition The incoming slide's resting transform.
 * @param {string} move.outgoingPosition The outgoing slide's resting transform.
 * @returns {{ animations: Animation[], revealDelay: number }} The running animations,
 *   and how long the incoming text waits before it appears, in milliseconds.
 */
function bannerTransitionAnimations(effect, { incoming, outgoing, direction, duration, easing, incomingPosition, outgoingPosition }) {
    /** @type {KeyframeAnimationOptions} */
    const eased = { duration, easing, fill: "both" };
    // Multi-step effects ease each step separately via per-keyframe easing.
    /** @type {KeyframeAnimationOptions} */
    const stepped = { duration, easing: "linear", fill: "both" };
    const layers = (/** @type {Element} */ slide) => Array.from(slide.querySelectorAll(":scope > :is(.editorsChoiceBackdrop, .editorsChoiceBlurhash)"));

    if (effect === "wipe") {
        const wipeStart = direction > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
        return {
            revealDelay: 0,
            animations: [
                incoming.animate([{ clipPath: wipeStart, opacity: 1 }, { clipPath: "inset(0 0% 0 0)", opacity: 1 }], eased),
                outgoing.animate([{ opacity: 1 }, { opacity: 1 }], eased),
            ],
        };
    }

    if (effect === "parallax") {
        // Slides push across while their artwork trails at half speed. Each slide is
        // clipped to its own box so the offset artwork never covers its neighbour.
        const shift = direction * 100;
        return {
            revealDelay: 0,
            animations: [
                incoming.animate([
                    { transform: `${incomingPosition} translateX(${shift}%)`, clipPath: "inset(0)", opacity: 1 },
                    { transform: incomingPosition, clipPath: "inset(0)", opacity: 1 },
                ], eased),
                outgoing.animate([
                    { transform: outgoingPosition, clipPath: "inset(0)", opacity: 1 },
                    { transform: `${outgoingPosition} translateX(${-shift}%)`, clipPath: "inset(0)", opacity: 1 },
                ], eased),
                ...layers(incoming).map((layer) => layer.animate([{ translate: `${-shift / 2}% 0` }, { translate: "0 0" }], eased)),
                ...layers(outgoing).map((layer) => layer.animate([{ translate: "0 0" }, { translate: `${shift / 2}% 0` }], eased)),
            ],
        };
    }

    if (effect === "dip") {
        // Out to the page background, a brief hold, then in.
        return {
            revealDelay: duration * 0.55,
            animations: [
                outgoing.animate([{ opacity: 1, easing }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], stepped),
                incoming.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55, easing }, { opacity: 1 }], stepped),
            ],
        };
    }

    if (effect === "stagger") {
        // Old text leaves first, the artwork crossfades, then the new text arrives
        // piece by piece through the reveal delay.
        const animations = [
            incoming.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25, easing }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], stepped),
            outgoing.animate([{ opacity: 1 }, { opacity: 1 }], stepped),
        ];
        const content = outgoing.querySelector(":scope > .editorsChoiceContent");
        if (content) {
            animations.push(content.animate([
                { opacity: 1, transform: "translateY(0)", easing },
                { opacity: 0, transform: "translateY(-0.6rem)", offset: 0.35 },
                { opacity: 0, transform: "translateY(-0.6rem)" },
            ], stepped));
        }
        return { revealDelay: duration * 0.6, animations };
    }

    if (effect === "iris") {
        // A circle opens from the incoming poster, or the centre when none is shown.
        const box = incoming.getBoundingClientRect();
        const poster = incoming.querySelector(".editorsChoicePosterButton, .editorsChoiceItemPoster")?.getBoundingClientRect();
        const origin = poster?.width
            ? `${Math.round(poster.left + poster.width / 2 - box.left)}px ${Math.round(poster.top + poster.height / 2 - box.top)}px`
            : "50% 50%";
        // The diagonal covers every corner from any origin inside the slide.
        const radius = Math.ceil(Math.hypot(box.width, box.height));
        const animations = [
            incoming.animate([
                { clipPath: `circle(0px at ${origin})`, opacity: 1 },
                { clipPath: `circle(${radius}px at ${origin})`, opacity: 1 },
            ], eased),
            outgoing.animate([{ opacity: 1 }, { opacity: 1 }], eased),
        ];
        // The old text fades out before the circle reaches it, and the new text's
        // reveal waits until then, so the two never show at once in the same place.
        const content = outgoing.querySelector(":scope > .editorsChoiceContent");
        if (content) {
            animations.push(content.animate([{ opacity: 1, easing }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], stepped));
        }
        return { revealDelay: duration * 0.35, animations };
    }

    // Fade + Zoom.
    return {
        revealDelay: 0,
        animations: [
            incoming.animate([{ opacity: 0, transform: `${incomingPosition} scale(1.08)` }, { opacity: 1, transform: `${incomingPosition} scale(1)` }], eased),
            outgoing.animate([{ opacity: 1 }, { opacity: 0 }], eased),
        ],
    };
}
