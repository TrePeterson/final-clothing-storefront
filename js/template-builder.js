// Cache each template after its first load. Using a separate client for templates
// keeps API authentication headers on API requests only.
const templateBuilder = {
    cache: new Map(),
    async render(name, model = {}) {
        if (!this.cache.has(name)) {
            this.cache.set(name, axios.get("templates/" + name + ".html").then(response => response.data));
        }
        try {
            return Mustache.render(await this.cache.get(name), model);
        } catch (error) {
            this.cache.delete(name);
            throw error;
        }
    }
};
