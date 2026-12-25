const money = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"});

const productService = {
    async search(filters = {}) {
        const response = await api.get("/products", {params: filters});
        return response.data;
    },
    photo(name) {
        if (name === "womens-jean-jacket.jpg") name = "jean-jacket.jpg";
        if (!name || !/^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(name) || name === "no-image.jpg") return "";
        return "images/products/" + encodeURIComponent(name);
    },
    present(product, categories) {
        return {
            ...product,
            category: categories.find(category => category.categoryId === product.categoryId)?.name || "Clothing",
            available: product.stock > 0,
            photo: this.photo(product.imageUrl),
            displayPrice: money.format(product.price)
        };
    }
};
