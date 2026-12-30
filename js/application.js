const main = document.getElementById("main");
const modal = document.getElementById("modal");
let pageVersion = 0;
let bagCount = 0;
let pendingProduct;
let noticeTimer;
let busy = false;
let lastReceipt;

async function header() {
    document.getElementById("header-user").innerHTML = await templateBuilder.render("header", {loggedIn: !!userService.user, count: bagCount});
}

function updateBag(cart) {
    bagCount = Object.values(cart.items || {}).reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.getElementById("bag-count");
    if (badge) badge.textContent = bagCount;
}

function notify(message) {
    const toast = document.getElementById("notice");
    clearTimeout(noticeTimer);
    toast.textContent = message;
    noticeTimer = setTimeout(() => { toast.textContent = ""; }, 5000);
}

function explain(error, fallback) {
    const body = error.response?.data;
    if (!error.response) return "Couldn’t reach the store. Check that the API is running, then try again.";
    return body?.detail || body?.message || fallback;
}

function panel(title, message, action, href) {
    const section = document.createElement("section");
    section.className = "shell page";
    const heading = document.createElement("h1");
    heading.textContent = title;
    const copy = document.createElement("p");
    copy.textContent = message;
    const link = document.createElement("a");
    link.className = "button dark";
    link.textContent = action;
    link.href = href;
    section.append(heading, copy, link);
    main.replaceChildren(section);
}

async function showAccount(mode = "login") {
    modal.innerHTML = await templateBuilder.render("login-form", {
        mode, register: mode === "register", passwordType: mode === "register" ? "new-password" : "current-password"
    });
    if (!modal.open) modal.showModal();
    modal.querySelector("[name=username]").focus();
}

async function navigate() {
    const version = ++pageVersion;
    const route = location.hash.slice(1);
    const current = () => version === pageVersion;
    if (route === "main") { main.focus(); return; }
    if (modal.open) modal.close();
    try {
        if (route === "receipt" && userService.user) {
            const saved = lastReceipt || JSON.parse(sessionStorage.getItem(userService.storageKey + ":receipt"));
            if (saved?.username === userService.user.username) {
                const receipt = saved.receipt;
                try {
                    const html = await templateBuilder.render("receipt", receipt);
                    if (!current()) return;
                    main.innerHTML = html;
                    document.getElementById("receipt-title").focus();
                } catch {
                    if (!current()) return;
                    panel("Order placed.", "Order #" + receipt.orderId + " · " + receipt.displayTotal, "Continue shopping", "#catalog");
                }
                window.scrollTo(0, 0);
                return;
            }
        }
        if (route === "bag" || route === "profile") {
            if (!userService.user) {
                panel(route === "bag" ? "Your bag." : "Your profile.", "Sign in to see your account.", "Browse the collection", "#catalog");
                await showAccount();
                return;
            }
            const profile = await profileService.loadProfile();
            let html;
            if (route === "profile") html = await templateBuilder.render("profile", profile);
            else {
                const cart = await cartService.load();
                if (!current()) return;
                updateBag(cart);
                html = await templateBuilder.render("cart", cartService.present(cart, profile));
            }
            if (!current()) return;
            main.innerHTML = html;
            window.scrollTo(0, 0);
            return;
        }
        let preloaded;
        if (!document.getElementById("filters")) {
            preloaded = await catalog.prepare();
            const html = await templateBuilder.render("home", catalog);
            if (!current()) return;
            main.innerHTML = html;
            const form = document.getElementById("filters");
            for (const [key, value] of Object.entries(catalog.filters)) form.elements[key].value = value;
        }
        const showDrop = route !== "catalog";
        await catalog.selectCollection(showDrop, preloaded);
        if (!current()) return;
        if (route === "catalog" || route === "drop") document.getElementById("catalog-title")?.focus();
        else window.scrollTo(0, 0);
    } catch (error) {
        if (!current()) return;
        if (error.response?.status === 401 && userService.user) {
            userService.logout();
            updateBag({});
            await header();
            await navigate();
            notify("Your session ended. Sign in again.");
            return;
        }
        panel("Store unavailable", explain(error, "We couldn’t load this page."), "Try again", location.hash || "#shop");
        main.querySelector("a").onclick = event => { event.preventDefault(); navigate(); };
    }
}

async function itemAction(button) {
    if (button.hasAttribute("data-detail")) {
        const product = catalog.products.find(p => String(p.productId) === button.dataset.detail);
        if (product) {
            modal.innerHTML = await templateBuilder.render("image-detail", product);
            modal.showModal();
        }
    } else if (button.hasAttribute("data-add")) {
        const id = button.dataset.add;
        if (!userService.user) {
            pendingProduct = id;
            await showAccount();
            return;
        }
        updateBag(await cartService.add(id));
        if (modal.open) modal.close();
        notify("Added to your bag.");
    } else {
        updateBag(await cartService.update(button.dataset.id, Number(button.dataset.quantity)));
        await navigate();
    }
}

async function handleAction(button) {
    switch (button.dataset.action) {
        case "close": pendingProduct = undefined; modal.close(); break;
        case "login": case "register": await showAccount(button.dataset.action); break;
        case "logout":
            userService.logout(); lastReceipt = undefined; pendingProduct = undefined; updateBag({}); await header();
            if (location.hash !== "#shop") location.hash = "shop"; else await navigate();
            notify("Signed out."); break;
        case "reset": document.getElementById("filters").reset(); break;
        case "clear-cart":
            if (window.confirm("Remove every item from your bag?")) {
                updateBag(await cartService.clear());
                await navigate();
            }
            break;
        case "checkout": {
            const order = await cartService.checkout();
            lastReceipt = {username: userService.user.username, receipt: cartService.receipt(order)};
            try {
                sessionStorage.setItem(userService.storageKey + ":receipt", JSON.stringify(lastReceipt));
            } catch { /* The current page can still display the completed order. */ }
            history.replaceState(null, "", "#receipt");
            updateBag({});
            await navigate();
            break;
        }
        case "copy-order": {
            try {
                await navigator.clipboard.writeText(button.dataset.order);
                notify("Order number copied.");
            } catch {
                notify("Your order number is #" + button.dataset.order + ".");
            }
            break;
        }
    }
}

document.addEventListener("click", async event => {
    const button = event.target.closest("[data-action], [data-add], [data-detail], [data-quantity]");
    if (!button || busy) return;
    busy = true;
    button.setAttribute("aria-busy", "true");
    try {
        if (button.dataset.action) await handleAction(button);
        else await itemAction(button);
    } catch (error) {
        notify(explain(error, "We couldn’t complete that action. Try again."));
    } finally {
        busy = false;
        button.removeAttribute("aria-busy");
    }
});

document.addEventListener("submit", async event => {
    const form = event.target;
    event.preventDefault();
    if (form.id === "filters") {
        try { await catalog.apply(form); } catch (error) { notify(explain(error, "Couldn’t apply the filters.")); }
        return;
    }
    if (busy) return;
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector("[type=submit]");
    const errorBox = form.querySelector(".form-error");
    errorBox.textContent = "";
    busy = true;
    button.disabled = true;
    try {
        if (form.id === "profile-form") {
            await profileService.updateProfile(data);
            notify("Profile saved.");
        } else {
            if (form.dataset.mode === "register") {
                if (data.password !== data.confirm) {
                    errorBox.textContent = "Your passwords must match."; return;
                }
                await userService.register(data.username.trim(), data.password, data.confirm);
            }
            await userService.login(data.username.trim(), data.password);
            modal.close();
            await header();
            const productId = pendingProduct;
            pendingProduct = undefined;
            updateBag(productId ? await cartService.add(productId) : await cartService.load());
            await navigate();
            notify(productId ? "Signed in and added to your bag." : "Signed in.");
        }
    } catch (error) {
        const message = explain(error, form.id === "profile-form" ? "Couldn’t save the profile." : "Check your username and password.");
        if (errorBox.isConnected && (modal.open || form.id === "profile-form")) errorBox.textContent = message;
        else notify(message);
    } finally {
        busy = false;
        button.disabled = false;
    }
});

// Measure a stationary panel so its tilt never changes the pointer coordinates.
const panelMotion = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
let hoveredPanel;
let panelFrame = 0;
let panelPointerX = 0;
let panelPointerY = 0;

function releasePanel() {
    if (!hoveredPanel) return;
    cancelAnimationFrame(panelFrame);
    panelFrame = 0;
    hoveredPanel.removeAttribute("data-panel-active");
    for (const key of ["--tilt-x", "--tilt-y", "--light-x", "--light-y"]) hoveredPanel.style.removeProperty(key);
    hoveredPanel = null;
}

function aimPanel() {
    panelFrame = 0;
    const bounds = hoveredPanel.getBoundingClientRect();
    if (!bounds.width || !bounds.height) { releasePanel(); return; }
    const x = Math.max(0, Math.min(1, (panelPointerX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (panelPointerY - bounds.top) / bounds.height));
    hoveredPanel.style.setProperty("--tilt-x", ((.5 - y) * 16).toFixed(2) + "deg");
    hoveredPanel.style.setProperty("--tilt-y", ((x - .5) * 18).toFixed(2) + "deg");
    hoveredPanel.style.setProperty("--light-x", (x * 100).toFixed(1) + "%");
    hoveredPanel.style.setProperty("--light-y", (y * 100).toFixed(1) + "%");
    hoveredPanel.setAttribute("data-panel-active", "");
}

document.addEventListener("pointermove", event => {
    if (!panelMotion.matches || event.pointerType !== "mouse" || event.buttons) { releasePanel(); return; }
    const panel = event.target.closest(".product, .drop-card, .hero, .masthead");
    if (panel !== hoveredPanel) { releasePanel(); hoveredPanel = panel; }
    if (!panel) return;
    panelPointerX = event.clientX;
    panelPointerY = event.clientY;
    if (!panelFrame) panelFrame = requestAnimationFrame(aimPanel);
}, {passive: true});
document.addEventListener("pointerout", event => {
    if (hoveredPanel && !hoveredPanel.contains(event.relatedTarget)) releasePanel();
});
document.addEventListener("pointerdown", releasePanel);
document.addEventListener("pointercancel", releasePanel);
document.addEventListener("keydown", releasePanel);
document.addEventListener("scroll", releasePanel, {capture: true, passive: true});
window.addEventListener("blur", releasePanel);
panelMotion.addEventListener("change", releasePanel);

document.addEventListener("reset", event => {
    if (event.target.id !== "filters") return;
    catalog.filters = {};
    event.target.elements.maxPrice.setCustomValidity("");
    catalog.show().catch(error => notify(explain(error, "Couldn’t reset the filters.")));
});
document.addEventListener("input", event => {
    if (event.target.form?.id === "filters") event.target.form.elements.maxPrice.setCustomValidity("");
});
document.addEventListener("error", event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.src.includes("/images/products/")) return;
    const fallback = document.createElement("span");
    fallback.className = "no-photo";
    fallback.textContent = "Photo unavailable";
    image.replaceWith(fallback);
}, true);
modal.addEventListener("cancel", () => { pendingProduct = undefined; });
window.addEventListener("hashchange", navigate);
(async function start() {
    await header();
    await navigate();
    if (userService.user && location.hash !== "#bag") {
        try { updateBag(await cartService.load()); } catch (error) {
            if (error.response?.status === 401) { userService.logout(); await header(); }
            else notify(explain(error, "Couldn’t load your bag."));
        }
    }
})();
