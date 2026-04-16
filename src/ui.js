function createListItem(user, selectedUserId) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "list-item";
    button.dataset.userId = String(user.id);
    button.textContent = user.name;

    if (user.id === selectedUserId) {
        button.classList.add("active");
    }

    return button;
}

function formatTimestamp(value) {
    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleString("ru-RU", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

export function createUi() {
    const elements = {
        authScreen: document.getElementById("auth-screen"),
        appScreen: document.getElementById("app-screen"),
        nameInput: document.getElementById("name-input"),
        emailInput: document.getElementById("email-input"),
        passwordInput: document.getElementById("password-input"),
        registerButton: document.getElementById("register-button"),
        loginButton: document.getElementById("login-button"),
        authStatus: document.getElementById("auth-status"),
        sessionCaption: document.getElementById("session-caption"),
        refreshButton: document.getElementById("refresh-button"),
        logoutButton: document.getElementById("logout-button"),
        usersStatus: document.getElementById("users-status"),
        contactsStatus: document.getElementById("contacts-status"),
        chatStatus: document.getElementById("chat-status"),
        usersList: document.getElementById("users-list"),
        contactsList: document.getElementById("contacts-list"),
        chatTitle: document.getElementById("chat-title"),
        chatSubtitle: document.getElementById("chat-subtitle"),
        messages: document.getElementById("messages"),
        messageForm: document.getElementById("message-form"),
        messageInput: document.getElementById("message-input"),
        sendButton: document.getElementById("send-button")
    };

    return {
        bindEvents(handlers) {
            elements.loginButton.addEventListener("click", handlers.onLogin);
            elements.registerButton.addEventListener("click", handlers.onRegister);
            elements.refreshButton.addEventListener("click", handlers.onRefresh);
            elements.logoutButton.addEventListener("click", handlers.onLogout);
            elements.messageForm.addEventListener("submit", handlers.onSend);

            elements.usersList.addEventListener("click", event => {
                const button = event.target.closest("[data-user-id]");
                if (button) {
                    handlers.onSelectUser(Number(button.dataset.userId));
                }
            });

            elements.contactsList.addEventListener("click", event => {
                const button = event.target.closest("[data-user-id]");
                if (button) {
                    handlers.onSelectUser(Number(button.dataset.userId));
                }
            });
        },

        getAuthFormValues() {
            return {
                name: elements.nameInput.value.trim(),
                email: elements.emailInput.value.trim(),
                password: elements.passwordInput.value
            };
        },

        getMessageText() {
            return elements.messageInput.value.trim();
        },

        clearMessageInput() {
            elements.messageInput.value = "";
        },

        render(state) {
            const isAuthenticated = Boolean(state.sessionUser);

            elements.authScreen.classList.toggle("hidden", isAuthenticated);
            elements.appScreen.classList.toggle("hidden", !isAuthenticated);

            elements.authStatus.textContent = state.authStatus;
            elements.usersStatus.textContent = state.usersStatus;
            elements.contactsStatus.textContent = state.contactsStatus;
            elements.chatStatus.textContent = state.chatStatus;

            elements.loginButton.disabled = state.isAuthenticating;
            elements.registerButton.disabled = state.isAuthenticating;
            elements.sendButton.disabled = !isAuthenticated || !state.selectedUserId || state.isSending;
            elements.messageInput.disabled = !isAuthenticated || !state.selectedUserId || state.isSending;

            if (state.sessionUser) {
                elements.sessionCaption.textContent = `Вы вошли как ${state.sessionUser.name} (#${state.sessionUser.id})`;
            } else {
                elements.sessionCaption.textContent = "";
            }

            const filteredUsers = state.users.filter(user => user.id !== state.sessionUser?.id);
            elements.usersList.replaceChildren();

            if (filteredUsers.length === 0) {
                const empty = document.createElement("li");
                empty.className = "empty-state";
                empty.textContent = "Пользователи не найдены.";
                elements.usersList.appendChild(empty);
            } else {
                filteredUsers.forEach(user => {
                    elements.usersList.appendChild(createListItem(user, state.selectedUserId));
                });
            }

            elements.contactsList.replaceChildren();

            if (state.contacts.length === 0) {
                const empty = document.createElement("li");
                empty.className = "empty-state";
                empty.textContent = "Контактов пока нет.";
                elements.contactsList.appendChild(empty);
            } else {
                state.contacts.forEach(user => {
                    elements.contactsList.appendChild(createListItem(user, state.selectedUserId));
                });
            }

            const selectedUser = state.users.find(user => user.id === state.selectedUserId)
                || state.contacts.find(user => user.id === state.selectedUserId);

            elements.chatTitle.textContent = selectedUser ? selectedUser.name : "Select user";
            elements.chatSubtitle.textContent = selectedUser
                ? "Сообщения обновляются автоматически."
                : "Выберите пользователя, чтобы открыть диалог.";

            elements.messages.replaceChildren();

            if (selectedUser && state.messages.length === 0) {
                const empty = document.createElement("div");
                empty.className = "empty-state";
                empty.textContent = "Сообщений пока нет.";
                elements.messages.appendChild(empty);
            }

            state.messages.forEach(message => {
                const wrapper = document.createElement("article");
                wrapper.className = "message";

                if (message.senderId === state.sessionUser?.id) {
                    wrapper.classList.add("me");
                }

                const meta = document.createElement("span");
                meta.className = "message-meta";
                meta.textContent = `${message.senderId === state.sessionUser?.id ? "Вы" : "Собеседник"} • ${formatTimestamp(message.createdAt)}`;

                const text = document.createElement("div");
                text.textContent = message.text;

                wrapper.append(meta, text);
                elements.messages.appendChild(wrapper);
            });

            if (elements.messages.childElementCount > 0) {
                elements.messages.scrollTop = elements.messages.scrollHeight;
            }
        }
    };
}
