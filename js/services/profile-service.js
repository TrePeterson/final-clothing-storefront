const profileService = {
    async loadProfile() {
        return (await api.get("/profile")).data;
    },
    async updateProfile(profile) {
        await api.put("/profile", profile);
    }
};
