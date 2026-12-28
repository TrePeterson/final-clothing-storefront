const userService = {
    storageKey: "final-clothing-session:" + config.baseUrl,
    user: null,
    restore() {
        try {
            const saved = JSON.parse(sessionStorage.getItem(this.storageKey));
            if (saved?.token && saved?.username) this.setUser(saved);
        } catch {
            this.logout();
        }
    },
    setUser(user) {
        this.user = user;
        api.defaults.headers.common.Authorization = "Bearer " + user.token;
        sessionStorage.setItem(this.storageKey, JSON.stringify(user));
    },
    async login(username, password) {
        const {data} = await api.post("/login", {username, password});
        this.setUser({username: data.user.username, token: data.token});
    },
    async register(username, password, confirmPassword) {
        await api.post("/register", {username, password, confirmPassword, role: "USER"});
    },
    logout() {
        delete api.defaults.headers.common.Authorization;
        sessionStorage.removeItem(this.storageKey);
        sessionStorage.removeItem(this.storageKey + ":receipt");
        this.user = null;
    }
};
userService.restore();
