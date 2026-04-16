const STORAGE_KEY = "messanger.session";

const listeners = new Set();

const state = {
    sessionUser: null,
    selectedUserId: null,
    users: [],
    contacts: [],
    messages: [],
    authStatus: "",
    usersStatus: "",
    contactsStatus: "",
    chatStatus: "",
    isAuthenticating: false,
    isSending: false
};

function emit() {
    for (const listener of listeners) {
        listener(state);
    }
}

function persistSession() {
    if (!state.sessionUser) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        sessionUser: state.sessionUser,
        selectedUserId: state.selectedUserId
    }));
}

export function getState() {
    return state;
}

export function updateState(patch) {
    Object.assign(state, patch);

    if (Object.prototype.hasOwnProperty.call(patch, "sessionUser") ||
        Object.prototype.hasOwnProperty.call(patch, "selectedUserId")) {
        persistSession();
    }

    emit();
}

export function subscribe(listener) {
    listeners.add(listener);
    listener(state);

    return () => listeners.delete(listener);
}

export function hydrateState() {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
        emit();
        return;
    }

    try {
        const saved = JSON.parse(raw);
        state.sessionUser = saved.sessionUser || null;
        state.selectedUserId = saved.selectedUserId || null;
    } catch {
        window.localStorage.removeItem(STORAGE_KEY);
    }

    emit();
}

export function resetSession() {
    Object.assign(state, {
        sessionUser: null,
        selectedUserId: null,
        users: [],
        contacts: [],
        messages: [],
        authStatus: "",
        usersStatus: "",
        contactsStatus: "",
        chatStatus: "",
        isAuthenticating: false,
        isSending: false
    });

    window.localStorage.removeItem(STORAGE_KEY);
    emit();
}
