// Storefront interactions are local so a click never needs a network request.
(() => {
    const bubble = document.querySelector("#cursor-bubble");
    const ripple = bubble.querySelector(".cursor-ripple");
    const modal = document.querySelector("#modal");
    const showBubble = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
    const controls = "a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, summary";
    let pulse;

    function hideBubble() {
        bubble.hidden = true;
        pulse?.cancel();
    }

    // Native dialogs render above the page. Keep the halo in their layer,
    // including when the dialog switches between sign-in and registration.
    function syncBubbleLayer() {
        const host = modal.open ? modal : document.body;
        if (bubble.parentNode !== host) host.append(bubble);
    }
    new MutationObserver(syncBubbleLayer).observe(modal, {attributes: true, attributeFilter: ["open"], childList: true});

    function positionBubble(event) {
        if (!showBubble.matches || event.pointerType !== "mouse") {
            hideBubble();
            return;
        }
        bubble.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        bubble.classList.toggle("over-control", Boolean(event.target.closest(controls)));
        bubble.hidden = false;
    }

    document.addEventListener("pointermove", positionBubble, {passive: true});
    document.addEventListener("pointerdown", event => {
        positionBubble(event);
        if (bubble.hidden || event.button !== 0) return;
        pulse?.cancel();
        pulse = ripple.animate([
            {transform: "scale(.65)", opacity: .95},
            {transform: "scale(1.85)", opacity: 0}
        ], {duration: 340, easing: "ease-out"});
    }, {passive: true});
    document.documentElement.addEventListener("pointerleave", hideBubble);
    document.addEventListener("keydown", hideBubble);
    window.addEventListener("blur", hideBubble);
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
