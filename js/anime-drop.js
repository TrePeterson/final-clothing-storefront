let selectedDropId;

function mountAnimeDrop(root, products) {
    const deck = root.querySelector(".drop-deck");
    const cards = [...deck.querySelectorAll(".drop-card")];
    const name = root.querySelector(".drop-name");
    const add = root.querySelector(".drop-add");
    const announcement = root.querySelector(".drop-announcement");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const total = cards.length;
    // Position is measured in cards. Keep the fraction while dragging so a card
    // can be halfway between the side of the stack and the center.
    let position = Math.max(0, products.findIndex(item => item.productId === selectedDropId));
    let target = position;
    let active = -1;
    let animation;
    let gesture;
    let ignoreClick = false;

    function wrap(index) {
        return ((index % total) + total) % total;
    }

    function offsetFrom(index, center) {
        if (total <= 2) return index - center;
        return wrap(index - center + total / 2) - total / 2;
    }

    const edge = total <= 2 ? 2 : Math.min(3, total / 2);
    deck.style.setProperty("--edge", edge);
    function draw(center) {
        position = center;
        for (const [index, card] of cards.entries()) {
            const offset = offsetFrom(index, center);
            const distance = Math.abs(offset);
            if (distance >= edge) {
                if (card.dataset.slot !== "away") {
                    card.dataset.slot = "away";
                    card.setAttribute("aria-hidden", "true");
                }
                continue;
            }
            card.dataset.slot = String(Math.round(offset));
            card.removeAttribute("aria-hidden");
            card.style.setProperty("--offset", offset.toFixed(4));
            card.style.setProperty("--distance", distance.toFixed(4));
        }
    }

    function select(index) {
        const next = wrap(index);
        if (next === active) return;
        active = next;
        const item = products[active];
        selectedDropId = item.productId;
        for (const [i, card] of cards.entries()) {
            const current = i === active;
            card.tabIndex = current ? 0 : -1;
            card.setAttribute("aria-current", String(current));
            card.setAttribute("aria-label", (current ? "View " : "Select ") + products[i].name);
            if (current) card.dataset.detail = item.productId;
            else delete card.dataset.detail;
        }
        root.querySelector(".drop-meta").textContent = [item.category, item.subCategory].filter(Boolean).join(" · ");
        name.textContent = item.name;
        name.dataset.detail = item.productId;
        root.querySelector(".drop-price").textContent = item.displayPrice;
        root.querySelector(".stock-count").textContent = item.available ? item.stock + " in stock" : "Sold out";
        add.disabled = !item.available;
        add.textContent = item.available ? "Add to bag" : "Sold out";
        add.dataset.add = item.productId;
    }

    function settle(index) {
        cancelAnimationFrame(animation);
        target = total <= 2 ? wrap(index) : index;
        select(target);
        announcement.textContent = products[active].name + ", " + (active + 1) + " of " + total;
        const start = position;
        if (reducedMotion.matches || start === target) {
            draw(target);
            return;
        }
        const began = performance.now();
        const duration = Math.min(340, 170 + 55 * Math.abs(target - start));
        function step(now) {
            if (!root.isConnected) return;
            const progress = Math.max(0, Math.min(1, (now - began) / duration));
            draw(target + (start - target) * (1 - progress) ** 3);
            if (progress < 1) animation = requestAnimationFrame(step);
        }
        animation = requestAnimationFrame(step);
    }

    settle(position);
    if (total === 1) return;
    root.querySelector(".previous").addEventListener("click", () => settle(target - 1));
    root.querySelector(".next").addEventListener("click", () => settle(target + 1));

    root.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        settle(target + (event.key === "ArrowRight" ? 1 : -1));
        if (event.target.closest(".drop-card")) cards[active].focus({preventScroll: true});
    });

    deck.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        cancelAnimationFrame(animation);
        ignoreClick = false;
        const spacing = parseFloat(getComputedStyle(deck).getPropertyValue("--spacing"));
        gesture = {
            id: event.pointerId, x: event.clientX, y: event.clientY, start: position,
            stride: Math.max(1, cards[0].offsetWidth * spacing), dragging: false
        };
        (event.target.closest(".drop-card") || deck).setPointerCapture(event.pointerId);
    });

    function followPointer(x) {
        let center = gesture.start + (gesture.x - x) / gesture.stride;
        if (total === 2) center = Math.max(0, Math.min(1, center));
        draw(center);
        target = Math.round(center);
        select(target);
    }

    deck.addEventListener("pointermove", event => {
        if (gesture?.id !== event.pointerId) return;
        if (!gesture.dragging) {
            const dx = Math.abs(event.clientX - gesture.x);
            const dy = Math.abs(event.clientY - gesture.y);
            if (dy > 8 && dy >= dx) {
                ignoreClick = true;
                gesture = null;
                settle(target);
                return;
            }
            if (dx < 6) return;
            gesture.dragging = true;
            deck.setPointerCapture(event.pointerId);
            deck.classList.add("dragging");
            if (deck.contains(document.activeElement)) document.activeElement.blur();
        }
        followPointer(event.clientX);
    });

    function endGesture(event) {
        if (gesture?.id !== event.pointerId) return;
        if (gesture.dragging) {
            ignoreClick = true;
            if (event.type === "pointerup") followPointer(event.clientX);
            deck.classList.remove("dragging");
        }
        gesture = null;
        settle(target);
    }

    deck.addEventListener("pointerup", endGesture);
    deck.addEventListener("pointercancel", endGesture);
    deck.addEventListener("lostpointercapture", event => {
        if (event.target === deck || !gesture?.dragging) endGesture(event);
    });

    deck.addEventListener("click", event => {
        if (ignoreClick && event.detail > 0) {
            ignoreClick = false;
            event.stopPropagation();
            return;
        }
        const index = cards.indexOf(event.target.closest(".drop-card"));
        if (index >= 0 && index !== active) {
            event.stopPropagation();
            settle(Math.round(position + offsetFrom(index, position)));
        }
    });
}
