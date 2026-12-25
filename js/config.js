// IntelliJ and the standard capstone API run on different ports.
const apiPort = new URLSearchParams(location.search).get("apiPort");
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const config = {baseUrl: "http://localhost:8080"};
if (isLocal && /^\d{1,5}$/.test(apiPort) && Number(apiPort) > 0 && Number(apiPort) <= 65535) {
    config.baseUrl = location.protocol + "//" + location.hostname + ":" + apiPort;
}

const api = axios.create({baseURL: config.baseUrl, timeout: 12000});
