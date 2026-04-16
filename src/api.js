import { config } from "./config.js";

async function readBody(response) {
    const text = await response.text();

    if (!text) {
        return null;
    }

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

function getErrorMessage(body, fallbackMessage) {
    if (!body) {
        return fallbackMessage;
    }

    if (typeof body === "string") {
        return body;
    }

    if (typeof body === "object") {
        return body.message || body.title || fallbackMessage;
    }

    return fallbackMessage;
}

async function request(path, options = {}) {
    const response = await fetch(`${config.apiBaseUrl}${path}`, {
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },
        ...options
    });

    const body = await readBody(response);

    if (!response.ok) {
        throw new Error(getErrorMessage(body, "Request failed"));
    }

    return body;
}

export function register(payload) {
    return request("/Auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
    });
}

export function login(payload) {
    return request("/Auth/login", {
        method: "POST",
        body: JSON.stringify(payload)
    });
}

export function getUsers() {
    return request("/Messages/users");
}

export function getContacts(userId) {
    return request(`/Messages/contacts/${userId}`);
}

export function getConversation(userId, selectedUserId) {
    const query = new URLSearchParams({
        user1: String(userId),
        user2: String(selectedUserId)
    });

    return request(`/Messages?${query.toString()}`);
}

export function sendMessage(payload) {
    return request("/Messages", {
        method: "POST",
        body: JSON.stringify(payload)
    });
}
