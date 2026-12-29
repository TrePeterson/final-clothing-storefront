// Storefront interactions are local so a click never needs a network request.
(() => {
    const bubble = document.querySelector("#cursor-bubble");
    const ripple = document.querySelector(".cursor-ripple");
    const modal = document.querySelector("#modal");
    const showBubble = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
    const controls = "a[href], button:enabled, select:enabled, summary";
    const diameter = 34;
    const ring = {x: 0, y: 0, width: diameter, height: diameter};
    let pointerX = 0;
    let pointerY = 0;
    let destination = {...ring};
    let needsMeasure = false;
    let frame = 0;
    let lastFrame = 0;
    let pulse;

    function hideBubble() {
        bubble.hidden = true;
        cancelAnimationFrame(frame);
        frame = 0;
        pulse?.cancel();
    }

    // Native dialogs render above the page. Keep the halo in their layer,
    // including when the dialog switches between sign-in and registration.
    function syncBubbleLayer() {
        const host = modal.open ? modal : document.body;
        if (bubble.parentNode !== host || ripple.parentNode !== host) {
            host.append(bubble, ripple);
            refreshTarget();
        }
    }
    new MutationObserver(syncBubbleLayer).observe(modal, {attributes: true, attributeFilter: ["open"], childList: true});

    function measureTarget() {
        const control = document.elementFromPoint(pointerX, pointerY)?.closest(controls);
        const rect = control?.getBoundingClientRect();
        // Wrap small actions, but let shoppers point freely at a product photo.
        const wrap = rect && rect.width <= 340 && rect.height <= 72;
        bubble.classList.toggle("over-control", Boolean(wrap));
        if (wrap) {
            return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
                width: rect.width + 10, height: rect.height + 8};
        }
        return {x: pointerX, y: pointerY, width: diameter, height: diameter};
    }

    function paintRing() {
        bubble.style.width = ring.width + "px";
        bubble.style.height = ring.height + "px";
        bubble.style.transform = `translate3d(${ring.x - ring.width / 2}px, ${ring.y - ring.height / 2}px, 0)`;
    }

    function glide(time) {
        frame = 0;
        if (needsMeasure) {
            destination = measureTarget();
            needsMeasure = false;
        }
        // Use elapsed time so the trail feels the same at 60 Hz and 144 Hz.
        const fraction = 1 - Math.exp(-Math.max(0, time - lastFrame) / 55);
        lastFrame = time;
        let moving = false;
        for (const key of Object.keys(ring)) {
            const distance = destination[key] - ring[key];
            if (Math.abs(distance) <= .12) ring[key] = destination[key];
            else {
                ring[key] += distance * fraction;
                moving = true;
            }
        }
        paintRing();
        if (moving) frame = requestAnimationFrame(glide);
    }

    function refreshTarget() {
        if (bubble.hidden) return;
        needsMeasure = true;
        if (!frame) {
            lastFrame = performance.now();
            frame = requestAnimationFrame(glide);
        }
    }

    function positionBubble(event) {
        if (!showBubble.matches || event.pointerType !== "mouse") {
            hideBubble();
            return;
        }
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (bubble.hidden) {
            Object.assign(ring, {x: pointerX, y: pointerY, width: diameter, height: diameter});
            paintRing();
            bubble.hidden = false;
        }
        refreshTarget();
    }

    document.addEventListener("pointermove", positionBubble, {passive: true});
    document.addEventListener("pointerdown", event => {
        positionBubble(event);
        if (bubble.hidden || event.button !== 0) return;
        pulse?.cancel();
        ripple.style.left = event.clientX + "px";
        ripple.style.top = event.clientY + "px";
        pulse = ripple.animate([
            {transform: "scale(.45)", opacity: .82},
            {transform: "scale(1.55)", opacity: 0}
        ], {duration: 300, easing: "ease-out"});
    }, {passive: true});
    document.documentElement.addEventListener("pointerleave", hideBubble);
    document.addEventListener("keydown", hideBubble);
    window.addEventListener("blur", hideBubble);
    document.addEventListener("scroll", refreshTarget, {capture: true, passive: true});
    window.addEventListener("resize", refreshTarget);
    showBubble.addEventListener("change", hideBubble);

    const toggle = document.querySelector("#sound-toggle");
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    const preference = "final-clothing-click-sound";
    let soundOn = true;
    let audio;
    try { soundOn = localStorage.getItem(preference) !== "off"; } catch { /* Use this tab’s preference. */ }

    function updateToggle() {
        toggle.setAttribute("aria-pressed", String(soundOn));
        toggle.title = soundOn ? "Mute click sounds" : "Enable click sounds";
    }
    toggle.hidden = false;
    updateToggle();

    async function playPop() {
        try {
            audio ??= new AudioEngine();
            if (audio.state !== "running") await audio.resume();
            if (!soundOn || audio.state !== "running") return;
            const now = audio.currentTime;
            const tone = audio.createOscillator();
            const volume = audio.createGain();
            tone.frequency.setValueAtTime(930, now);
            tone.frequency.exponentialRampToValueAtTime(420, now + .072);
            volume.gain.setValueAtTime(.0001, now);
            volume.gain.exponentialRampToValueAtTime(.16, now + .004);
            volume.gain.exponentialRampToValueAtTime(.0001, now + .082);
            tone.connect(volume);
            volume.connect(audio.destination);
            tone.onended = () => { tone.disconnect(); volume.disconnect(); };
            tone.start(now);
            tone.stop(now + .085);
        } catch { /* Audio may be unavailable while the store is open. */ }
    }

    document.addEventListener("click", event => {
        if (!event.isTrusted || event.button !== 0) return;
        if (toggle.contains(event.target)) {
            soundOn = !soundOn;
            updateToggle();
            try { localStorage.setItem(preference, soundOn ? "on" : "off"); } catch { /* The toggle still works in this tab. */ }
        }
        if (soundOn) playPop();
    }, {capture: true});
})();
