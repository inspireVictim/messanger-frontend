import {
    getContacts,
    getConversation,
    getUsers,
    login,
    register,
    sendMessage
} from "./api.js";
import { createUi } from "./ui.js";
import { getState, hydrateState, resetSession, subscribe, updateState } from "./state.js";

const ui = createUi();
const POLL_INTERVAL_MS = 5000;

let pollHandle = null;

function requireAuth() {
    const state = getState();

    if (!state.sessionUser) {
        throw new Error("Сначала выполните вход.");
    }

    return state.sessionUser;
}

function validateAuthForm(requireName) {
    const values = ui.getAuthFormValues();

    if (requireName && !values.name) {
        throw new Error("Введите имя.");
    }

    if (!values.email) {
        throw new Error("Введите email.");
    }

    if (!values.password) {
        throw new Error("Введите пароль.");
    }

    return values;
}

async function loadUsersList() {
    const users = await getUsers();
    updateState({
        users,
        usersStatus: users.length ? "" : "Пользователей пока нет."
    });
}

async function loadContactsList() {
    const sessionUser = requireAuth();
    const contacts = await getContacts(sessionUser.id);

    updateState({
        contacts,
        contactsStatus: contacts.length ? "" : "Контакты появятся после обмена сообщениями."
    });
}

async function loadMessagesForSelection() {
    const state = getState();
    const sessionUser = requireAuth();

    if (!state.selectedUserId) {
        updateState({
            messages: [],
            chatStatus: ""
        });
        return;
    }

    updateState({
        chatStatus: "Загружаю сообщения..."
    });

    const messages = await getConversation(sessionUser.id, state.selectedUserId);

    updateState({
        messages,
        chatStatus: messages.length ? "" : "Диалог пуст."
    });
}

async function refreshData() {
    const state = getState();

    if (!state.sessionUser) {
        return;
    }

    try {
        await Promise.all([
            loadUsersList(),
            loadContactsList()
        ]);

        if (state.selectedUserId) {
            await loadMessagesForSelection();
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Не удалось обновить данные.";
        updateState({
            usersStatus: message,
            contactsStatus: message,
            chatStatus: message
        });
    }
}

function restartPolling() {
    if (pollHandle) {
        window.clearInterval(pollHandle);
    }

    const state = getState();

    if (!state.sessionUser) {
        pollHandle = null;
        return;
    }

    pollHandle = window.setInterval(() => {
        refreshData();
    }, POLL_INTERVAL_MS);
}

async function bootstrapAuthenticatedState() {
    updateState({
        usersStatus: "Загружаю пользователей...",
        contactsStatus: "Загружаю контакты...",
        chatStatus: getState().selectedUserId ? "Загружаю сообщения..." : ""
    });

    await refreshData();
    restartPolling();
}

async function handleLogin() {
    try {
        const values = validateAuthForm(false);

        updateState({
            isAuthenticating: true,
            authStatus: "Выполняю вход..."
        });

        const sessionUser = await login({
            email: values.email,
            password: values.password
        });

        updateState({
            sessionUser,
            authStatus: "",
            isAuthenticating: false
        });

        await bootstrapAuthenticatedState();
    } catch (error) {
        updateState({
            isAuthenticating: false,
            authStatus: error instanceof Error ? error.message : "Не удалось выполнить вход."
        });
    }
}

async function handleRegister() {
    try {
        const values = validateAuthForm(true);

        updateState({
            isAuthenticating: true,
            authStatus: "Регистрирую пользователя..."
        });

        const result = await register(values);
        const message = typeof result === "string" ? result : "Пользователь зарегистрирован.";

        updateState({
            isAuthenticating: false,
            authStatus: `${message} Теперь можно войти.`
        });
    } catch (error) {
        updateState({
            isAuthenticating: false,
            authStatus: error instanceof Error ? error.message : "Не удалось зарегистрироваться."
        });
    }
}

async function handleSelectUser(userId) {
    updateState({
        selectedUserId: userId,
        messages: []
    });

    try {
        await loadMessagesForSelection();
    } catch (error) {
        updateState({
            chatStatus: error instanceof Error ? error.message : "Не удалось загрузить диалог."
        });
    }
}

async function handleSend(event) {
    event.preventDefault();

    try {
        const sessionUser = requireAuth();
        const state = getState();
        const text = ui.getMessageText();

        if (!state.selectedUserId) {
            throw new Error("Выберите пользователя.");
        }

        if (!text) {
            throw new Error("Введите сообщение.");
        }

        updateState({
            isSending: true,
            chatStatus: "Отправляю сообщение..."
        });

        await sendMessage({
            senderId: sessionUser.id,
            receiverId: state.selectedUserId,
            text
        });

        ui.clearMessageInput();

        await Promise.all([
            loadMessagesForSelection(),
            loadContactsList()
        ]);

        updateState({
            isSending: false,
            chatStatus: ""
        });
    } catch (error) {
        updateState({
            isSending: false,
            chatStatus: error instanceof Error ? error.message : "Не удалось отправить сообщение."
        });
    }
}

function handleLogout() {
    if (pollHandle) {
        window.clearInterval(pollHandle);
        pollHandle = null;
    }

    resetSession();
}

async function handleRefresh() {
    await refreshData();
}

ui.bindEvents({
    onLogin: handleLogin,
    onRegister: handleRegister,
    onRefresh: handleRefresh,
    onLogout: handleLogout,
    onSend: handleSend,
    onSelectUser: handleSelectUser
});

subscribe(state => {
    ui.render(state);
});

hydrateState();

if (getState().sessionUser) {
    bootstrapAuthenticatedState().catch(error => {
        updateState({
            authStatus: error instanceof Error ? error.message : "Не удалось восстановить сессию."
        });
    });
}
