let selectedDropId;

function mountAnimeDrop(root, products) {
    const deck = root.querySelector(".drop-deck");
    const cards = [...deck.querySelectorAll(".drop-card")];
    const name = root.querySelector(".drop-name");
    const add = root.querySelector(".drop-add");
    const total = cards.length;
    let active = 0;

    function select(index) {
        active = (index + total) % total;
        const item = products[active];
        selectedDropId = item.productId;
        for (const [i, card] of cards.entries()) {
            let offset = (i - active + total) % total;
            if (offset > total / 2) offset -= total;
            const visible = Math.abs(offset) <= 2 && !(total === 4 && offset === 2);
            card.dataset.slot = visible ? String(offset) : "away";
            card.tabIndex = i === active ? 0 : -1;
            card.setAttribute("aria-hidden", String(!visible));
            card.setAttribute("aria-current", String(i === active));
            card.setAttribute("aria-label", (i === active ? "View " : "Select ") + products[i].name);
            if (i === active) card.dataset.detail = item.productId;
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
        root.querySelector(".drop-announcement").textContent = item.name + ", " + (active + 1) + " of " + total;
    }

    select(Math.max(0, products.findIndex(item => item.productId === selectedDropId)));
    if (total === 1) return;
    root.querySelector(".previous").addEventListener("click", () => select(active - 1));
    root.querySelector(".next").addEventListener("click", () => select(active + 1));

    root.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        select(active + (event.key === "ArrowRight" ? 1 : -1));
        if (event.target.closest(".drop-card")) cards[active].focus({preventScroll: true});
    });

    let gesture;
    let ignoreClick = false;
    deck.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        ignoreClick = false;
        gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false};
    });
    deck.addEventListener("pointermove", event => {
        if (gesture?.id !== event.pointerId) return;
        const dx = event.clientX - gesture.x;
        const dy = event.clientY - gesture.y;
        if (!gesture.dragging) {
            if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) { gesture = null; return; }
            if (Math.abs(dx) < 9) return;
            gesture.dragging = true;
            deck.setPointerCapture(event.pointerId);
            deck.classList.add("dragging");
        }
        deck.style.setProperty("--pull", Math.max(-110, Math.min(110, dx * .72)) + "px");
    });
    function endGesture(event) {
        if (gesture?.id !== event.pointerId) return;
        const dx = event.clientX - gesture.x;
        if (gesture.dragging) {
            ignoreClick = true;
            if (event.type === "pointerup" && Math.abs(dx) >= 32) select(active + (dx < 0 ? 1 : -1));
        }
        gesture = null;
        deck.classList.remove("dragging");
        deck.style.removeProperty("--pull");
    }
    deck.addEventListener("pointerup", endGesture);
    deck.addEventListener("pointercancel", endGesture);
    deck.addEventListener("lostpointercapture", event => {
        if (event.target === deck) endGesture(event);
    });
    deck.addEventListener("pointerleave", () => { if (!gesture?.dragging) gesture = null; });

    deck.addEventListener("click", event => {
        if (ignoreClick && event.detail > 0) {
            ignoreClick = false;
            event.stopPropagation();
            return;
        }
        const index = cards.indexOf(event.target.closest(".drop-card"));
        if (index >= 0 && index !== active) {
            // This click brings a card forward. The next click opens its product details.
            event.stopPropagation();
            select(index);
        }
    });
}
