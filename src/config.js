const runtimeApiBaseUrl = window.__APP_CONFIG__?.apiBaseUrl;

function getDefaultApiBaseUrl() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
        return `${window.location.origin}/api`;
    }

    return "http://localhost:5241/api";
}

export const config = {
    apiBaseUrl: (runtimeApiBaseUrl || getDefaultApiBaseUrl()).replace(/\/+$/, "")
};
