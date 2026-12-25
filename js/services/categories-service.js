const categoryService = {
    async getAllCategories() {
        return (await api.get("/categories")).data;
    }
};
