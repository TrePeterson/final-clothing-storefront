const cartService = {
    async load() {
        return (await api.get("/cart")).data;
    },
    async add(productId) {
        return (await api.post("/cart/products/" + productId)).data;
    },
    async update(productId, quantity) {
        return (await api.put("/cart/products/" + productId, {quantity})).data;
    },
    async clear() {
        return (await api.delete("/cart")).data;
    },
    async checkout() {
        return (await api.post("/orders")).data;
    },
    present(cart, profile) {
        const items = Object.values(cart.items || {}).map(item => ({
            ...item,
            previous: item.quantity - 1,
            next: item.quantity + 1,
            canIncrease: item.quantity < item.product.stock,
            canDecrease: item.quantity > 1,
            photo: productService.photo(item.product.imageUrl),
            unitPrice: money.format(item.product.price),
            displayLineTotal: money.format(item.lineTotal)
        }));
        return {
            ...profile, items, hasItems: items.length > 0,
            ready: ["address", "city", "state", "zip"].every(key => profile[key]?.trim()) && profile.address.length <= 100,
            displayTotal: money.format(cart.total)
        };
    }
};
