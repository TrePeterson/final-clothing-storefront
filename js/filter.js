// The campaign uses stable asset names so it also works on an upgraded store
// whose existing products already use the seed IDs.
const campaignImages = [
    "final-flash-tee.webp", "potara-fusion-hoodie.webp",
    "capsule-courier-jacket.webp", "shenron-high-tops.webp",
    "majin-beanie.webp", "shinobi-gloves.webp", "saiyan-crew-socks.webp", "gojo-satoru-tee.webp",
    "akatsuki-cloud-tee.webp", "majin-vegeta-tee.webp", "claws-of-calamity-gloves.webp", "majin-crew-socks.webp",
    "death-note-tee.webp", "l-tee.webp", "death-note-beanie.webp", "death-note-notebook.webp"
];

const catalog = {
    categories: [], colors: [], products: [], filters: {}, request: 0,
    async prepare() {
        const [categories, products] = await Promise.all([categoryService.getAllCategories(), productService.search()]);
        this.categories = categories;
        this.colors = [...new Set(products.map(product => product.subCategory).filter(Boolean))].sort();
        return products;
    },
    async selectCollection(showDrop, preloaded) {
        this.showDrop = showDrop;
        const filters = document.getElementById("filters");
        filters.hidden = showDrop;
        document.getElementById("catalog-title").textContent = showDrop ? "The anime drop" : "All clothing";
        const link = document.getElementById("collection-switch");
        link.href = showDrop ? "#catalog" : "#drop";
        link.firstChild.textContent = showDrop ? "Shop all clothing " : "Shop the anime drop ";
        const usePreloaded = showDrop || !Object.keys(this.filters).length;
        await this.show(usePreloaded ? preloaded : undefined);
    },
    async show(preloaded) {
        const sequence = ++this.request;
        const container = document.getElementById("content");
        if (!container) return;
        container.setAttribute("aria-busy", "true");
        try {
            const showDrop = this.showDrop;
            let records = preloaded || await productService.search(showDrop ? {} : this.filters);
            if (showDrop) {
                records = campaignImages.flatMap(image => records.filter(item => item.imageUrl === image));
            }
            const products = records.map(product => productService.present(product, this.categories));
            const useCarousel = showDrop && products.length > 0;
            const html = await templateBuilder.render(useCarousel ? "anime-drop" : "product", {
                products, showDrop, canBrowse: products.length > 1
            });
            if (sequence !== this.request || !container.isConnected) return;
            this.products = products;
            container.innerHTML = html;
            if (useCarousel) mountAnimeDrop(container.firstElementChild, products);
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
