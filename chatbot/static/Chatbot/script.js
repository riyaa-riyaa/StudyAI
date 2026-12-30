const chatSearch = document.getElementById("chatSearch");
const chatArea = document.getElementById("chatArea");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const newChatBtn = document.getElementById("newChatBtn");
const historyList = document.getElementById("historyList");
const welcome = document.getElementById("welcome");
const exportChatBtn = document.getElementById("exportChatBtn");
const exportPdfBtn = document.getElementById("exportPdfBtn");
const exportDropdownBtn = document.getElementById("exportDropdownBtn");
const exportMenu = document.getElementById("exportMenu");

let activeConversationId = null;


// CSRF TOKEN
function getCookie(name) {

    let cookieValue = null;

    if (document.cookie) {

        const cookies = document.cookie.split(";");

        for (let cookie of cookies) {

            cookie = cookie.trim();

            if (cookie.startsWith(name + "=")) {
                cookieValue = decodeURIComponent(
                    cookie.substring(name.length + 1)
                );
                break;
            }
        }
    }

    return cookieValue;
}


// DISPLAY MESSAGE



function addMessage(message, role) {

    const messageDiv = document.createElement("div");

    messageDiv.className = role === "user"
        ? "message user-message"
        : "message ai-message";

    const messageText = document.createElement("div");
    messageText.className = "message-text";

    if (role === "assistant") {

        // Convert Markdown into HTML
        const htmlContent = marked.parse(message);
        messageText.innerHTML = DOMPurify.sanitize(htmlContent);

        // Syntax highlighting + Copy Code button
        messageText.querySelectorAll("pre code").forEach((block) => {

            hljs.highlightElement(block);

            const pre = block.parentElement;

            const codeHeader = document.createElement("div");
            codeHeader.className = "code-header";

            const language = document.createElement("span");
            language.className = "code-language";

            const languageClass = [...block.classList].find(cls =>
                cls.startsWith("language-")
            );

            language.textContent = languageClass
                ? languageClass.replace("language-", "")
                : "Code";

            const copyCodeButton = document.createElement("button");
            copyCodeButton.className = "copy-code-btn";
            copyCodeButton.innerHTML = "▢ Copy code";

            copyCodeButton.addEventListener("click", async function () {
                try {
                    await navigator.clipboard.writeText(block.textContent);

                    copyCodeButton.innerHTML = "✓ Copied!";

                    setTimeout(() => {
                        copyCodeButton.innerHTML = "▢ Copy code";
                    }, 2000);

                } catch (error) {
                    console.log("Code copy error:", error);
                }
            });

            codeHeader.appendChild(language);
            codeHeader.appendChild(copyCodeButton);

            pre.parentElement.insertBefore(codeHeader, pre);
        });

    } else {
        messageText.textContent = message;
    }

    // Copy complete AI response button
    if (role === "assistant") {

        const actionsDiv = document.createElement("div");
        actionsDiv.className = "message-actions";

        const copyButton = document.createElement("button");
        copyButton.className = "copy-btn";
        copyButton.innerHTML = "▢";
        copyButton.title = "Copy response";

        copyButton.addEventListener("click", async function () {
            try {
                await navigator.clipboard.writeText(message);

                copyButton.innerHTML = "✓";
                copyButton.title = "Copied!";

                setTimeout(() => {
                    copyButton.innerHTML = "▢";
                    copyButton.title = "Copy response";
                }, 2000);

            } catch (error) {
                console.log("Copy error:", error);
            }
        });

        actionsDiv.appendChild(copyButton);
        messageDiv.appendChild(actionsDiv);
    }

    messageDiv.appendChild(messageText);

    chatArea.appendChild(messageDiv);
    chatArea.scrollTop = chatArea.scrollHeight;
}

// RESET CHAT AREA
function resetChatArea() {

    chatArea.innerHTML = "";

    const welcomeDiv = document.createElement("div");

    welcomeDiv.className = "welcome";

    welcomeDiv.innerHTML = `
        <h1>How can I help you today?</h1>
        <p>Ask questions and learn something new.</p>
    `;

    chatArea.appendChild(welcomeDiv);

    return welcomeDiv;
}


// CREATE NEW CONVERSATION

function createNewChat() {

    // Do not create a database conversation yet
    activeConversationId = null;

    // Show a fresh blank chat
    chatArea.innerHTML = "";

    const welcomeDiv = document.createElement("div");

    welcomeDiv.className = "welcome";

    welcomeDiv.innerHTML = `
        <h1>How can I help you today?</h1>
        <p>Ask questions and learn something new.</p>
    `;

    chatArea.appendChild(welcomeDiv);

    // Keep existing history unchanged
    loadHistory();

    userInput.value = "";
    userInput.focus();
}
// LOAD CHAT HISTORY
async function loadHistory() {

    try {

        const response = await fetch("/history/");
        const data = await response.json();

        if (!response.ok) {
            throw new Error("Could not load chat history.");
        }

        historyList.innerHTML = "";

        if (data.conversations.length === 0) {
            historyList.textContent = "No conversations yet";
            return;
        }

        data.conversations.forEach(conversation => {

            const item = document.createElement("div");
            item.className = "history-item";

            if (conversation.id === activeConversationId) {
                item.classList.add("active");
            }

            // Chat title button
            const titleButton = document.createElement("button");
            titleButton.className = "history-title";
            titleButton.textContent = conversation.title;

            titleButton.addEventListener("click", () => {
                openConversation(conversation.id);
            });

            // Rename button
            const renameButton = document.createElement("button");
            renameButton.className = "rename-chat";
            renameButton.textContent = "✏️";
            renameButton.title = "Rename conversation";

            renameButton.addEventListener("click", async () => {

                const newTitle = prompt(
                    "Enter new chat name:",
                    conversation.title
                );

                if (newTitle === null) {
                    return;
                }

                const trimmedTitle = newTitle.trim();

                if (!trimmedTitle) {
                    alert("Chat name cannot be empty!");
                    return;
                }

                if (trimmedTitle.length > 200) {
                    alert("Chat name must be under 200 characters!");
                    return;
                }

                try {

                    const renameResponse = await fetch(
                        `/rename-chat/${conversation.id}/`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "X-CSRFToken": getCookie("csrftoken")
                            },
                            body: JSON.stringify({
                                title: trimmedTitle
                            })
                        }
                    );

                    const result = await renameResponse.json();

                    if (!renameResponse.ok) {
                        throw new Error(
                            result.error || "Could not rename chat."
                        );
                    }

                    await loadHistory();

                } catch (error) {

                    console.error("Rename error:", error);
                    alert(error.message);

                }

            });

            // Delete button
            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-chat";
            deleteButton.textContent = "×";
            deleteButton.title = "Delete conversation";

            deleteButton.addEventListener("click", () => {
                deleteConversation(conversation.id);
            });

            item.appendChild(titleButton);
            item.appendChild(renameButton);
            item.appendChild(deleteButton);

            historyList.appendChild(item);

        });

    } catch (error) {

        console.log("History error:", error);

    }
}

// EXPORT CHAT AS TXT FILE

exportChatBtn.addEventListener("click", function () {

    const messages = chatArea.querySelectorAll(".message");

    if (messages.length === 0) {
        alert("There is no conversation to export!");
        return;
    }

    let chatContent = "StudyAI - Chat Conversation\n";
    chatContent += "================================\n\n";

    messages.forEach(message => {

        const isUser = message.classList.contains("user-message");

        const role = isUser ? "You" : "StudyAI";

        const messageText = message.querySelector(".message-text");

        if (messageText) {

            chatContent += role + ":\n";
            chatContent += messageText.innerText + "\n\n";
            chatContent += "--------------------------------\n\n";

        }

    });

    const blob = new Blob(
        [chatContent],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const downloadLink = document.createElement("a");

    downloadLink.href = url;
    // Get current conversation title
    const activeTitle = historyList
        .querySelector(".history-item.active .history-title");

    let fileName = activeTitle ? activeTitle.textContent.trim() : "StudyAI_Chat";

    // Remove invalid filename characters
    fileName = fileName.replace(/[<>:"/\\|?*]/g, "_");

    // Set dynamic filename
    downloadLink.download = fileName + ".txt";

    document.body.appendChild(downloadLink);

    downloadLink.click();

    document.body.removeChild(downloadLink);

    URL.revokeObjectURL(url);

});

// SEARCH CHAT HISTORY

chatSearch.addEventListener("input", function () {

    const searchText = chatSearch.value.toLowerCase().trim();

    const historyItems = historyList.querySelectorAll(".history-item");

    historyItems.forEach(item => {

        const chatTitle = item
            .querySelector(".history-title")
            .textContent.toLowerCase();

        if (chatTitle.includes(searchText)) {
            item.style.display = "flex";
        } else {
            item.style.display = "none";
        }

    });

});



// OPEN OLD CONVERSATION
async function openConversation(id) {

    try {

        const response = await fetch(`/conversation/${id}/`);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not open conversation.");
        }

        activeConversationId = data.conversation_id;

        chatArea.innerHTML = "";

        data.messages.forEach(item => {
            addMessage(item.message, item.role);
        });

        if (data.messages.length === 0) {
            resetChatArea();
        }

        await loadHistory();

    } catch (error) {

        alert(error.message);

    }
}


// DELETE CONVERSATION
async function deleteConversation(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this conversation?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await fetch(`/delete-chat/${id}/`, {

            method: "POST",

            headers: {
                "X-CSRFToken": getCookie("csrftoken")
            }

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not delete conversation.");
        }

        if (activeConversationId === id) {
            activeConversationId = null;
            resetChatArea();
        }

        await loadHistory();

    } catch (error) {

        alert(error.message);

    }
}


// SEND MESSAGE
async function sendMessage() {

    const message = userInput.value.trim();

    if (!message || sendBtn.disabled) {
        return;
    }

    sendBtn.disabled = true;

    userInput.value = "";

    try {

        // Create a new conversation if none is selected
        if (!activeConversationId) {
            const createResponse = await fetch("/create-chat/", {

                method: "POST",

                headers: {
                    "X-CSRFToken": getCookie("csrftoken")
                }

            });

            const createData = await createResponse.json();

            if (!createResponse.ok) {
                throw new Error(createData.error || "Could not create chat.");
            }

            activeConversationId = createData.conversation_id;
        }

        addMessage(message, "user");

        const loading = document.createElement("div");

        loading.className = "message ai-message";

        loading.textContent = "AI is thinking...";

        chatArea.appendChild(loading);

        const response = await fetch("/chat/", {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCookie("csrftoken")
            },

            body: JSON.stringify({
                message: message,
                conversation_id: activeConversationId
            })

        });

        const data = await response.json();

        loading.remove();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
        }

        addMessage(data.reply, "assistant");

        await loadHistory();

    } catch (error) {

        addMessage(error.message, "assistant");

    } finally {

        sendBtn.disabled = false;

        userInput.focus();

    }
}


// BUTTON EVENTS
sendBtn.addEventListener("click", sendMessage);

newChatBtn.addEventListener("click", createNewChat);


// ENTER KEY
userInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});


// SUGGESTION BUTTONS
document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", function() {

        userInput.value = this.textContent;

        sendMessage();

    });

});


// INITIAL LOAD
loadHistory();

// EXPORT CHAT AS PDF

exportPdfBtn.addEventListener("click", function () {

    const messages = chatArea.querySelectorAll(".message");

    if (messages.length === 0) {
        alert("There is no conversation to export!");
        return;
    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF();

    const activeTitle = historyList.querySelector(
        ".history-item.active .history-title"
    );

    let chatTitle = activeTitle
        ? activeTitle.textContent.trim()
        : "StudyAI Chat";

    // PDF heading
    pdf.setFontSize(18);
    pdf.text(chatTitle, 15, 20);

    pdf.setFontSize(10);
    pdf.text("Exported from StudyAI", 15, 28);

    let y = 40;

    messages.forEach(message => {

        const isUser = message.classList.contains("user-message");

        const role = isUser ? "You" : "StudyAI";

        const messageText = message.querySelector(".message-text");

        if (!messageText) return;

        const content = messageText.innerText;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);

        if (y > 270) {
            pdf.addPage();
            y = 20;
        }

        pdf.text(role + ":", 15, y);

        y += 7;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        const lines = pdf.splitTextToSize(content, 180);

        lines.forEach(line => {

            if (y > 280) {
                pdf.addPage();
                y = 20;
            }

            pdf.text(line, 15, y);

            y += 6;

        });

        y += 8;

    });

    // Clean filename
    let fileName = chatTitle.replace(/[<>:"/\\|?*]/g, "_");

    pdf.save(fileName + ".pdf");

});

// EXPORT DROPDOWN TOGGLE

exportDropdownBtn.addEventListener("click", function (event) {

    event.stopPropagation();

    exportMenu.classList.toggle("show");

});

// Close dropdown when clicking outside

document.addEventListener("click", function (event) {

    if (!event.target.closest(".export-dropdown")) {
        exportMenu.classList.remove("show");
    }

});

// Close dropdown after selecting an option

document.getElementById("exportPdfBtn").addEventListener("click", function () {
    exportMenu.classList.remove("show");
});

document.getElementById("exportChatBtn").addEventListener("click", function () {
    exportMenu.classList.remove("show");
});
// =================================
// RESPONSIVE MOBILE SIDEBAR
// =================================

const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const sidebar = document.querySelector(".sidebar");

// Open Sidebar
mobileMenuBtn.addEventListener("click", function () {
    sidebar.classList.add("sidebar-open");
    sidebarOverlay.classList.add("overlay-active");
});

// Close Sidebar
sidebarOverlay.addEventListener("click", function () {
    closeMobileSidebar();
});

function closeMobileSidebar() {
    sidebar.classList.remove("sidebar-open");
    sidebarOverlay.classList.remove("overlay-active");
}

// Close after selecting a chat
historyList.addEventListener("click", function (event) {
    if (event.target.closest(".history-title")) {
        closeMobileSidebar();
    }
});

// Close after clicking New Chat
newChatBtn.addEventListener("click", function () {
    closeMobileSidebar();
});