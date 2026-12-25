const catalog = {
    categories: [], colors: [], products: [], filters: {}, request: 0,
    async prepare() {
        const [categories, products] = await Promise.all([categoryService.getAllCategories(), productService.search()]);
        this.categories = categories;
        this.colors = [...new Set(products.map(product => product.subCategory).filter(Boolean))].sort();
        return products;
    },
    async show(preloaded) {
        const sequence = ++this.request;
        const container = document.getElementById("content");
        if (!container) return;
        container.setAttribute("aria-busy", "true");
        try {
            const records = preloaded || await productService.search(this.filters);
            const products = records.map(product => productService.present(product, this.categories));
            const html = await templateBuilder.render("product", {products});
            if (sequence !== this.request || !container.isConnected) return;
            this.products = products;
            container.innerHTML = html;
            document.getElementById("product-count").textContent = products.length + (products.length === 1 ? " piece" : " pieces");
        } finally {
            if (sequence === this.request) container.removeAttribute("aria-busy");
        }
    },
    apply(form) {
        const filters = Object.fromEntries([...new FormData(form)].filter(([, value]) => value !== ""));
        if (filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice)) {
            form.elements.maxPrice.setCustomValidity("Maximum price must be at least the minimum price.");
            form.elements.maxPrice.reportValidity();
            return Promise.resolve();
        }
        this.filters = filters;
        return this.show();
    }
};
