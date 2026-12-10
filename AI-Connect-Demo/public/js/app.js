
"use strict";

const chatBox = document.getElementById("chat-box");
const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");
const statusText = document.getElementById("status");
const clearButton = document.getElementById("clear-chat");
const welcomeScreen = document.getElementById("welcome-screen");

let conversationHistory = [];
let isLoading = false;

function addMessage(text, role) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  const content = document.createElement("div");
  content.className = "message-content";
  content.textContent = text;

  message.appendChild(content);
  chatBox.appendChild(message);

  chatBox.scrollTop = chatBox.scrollHeight;

  return content;
}

function setLoading(loading) {
  isLoading = loading;
  sendButton.disabled = loading;
  input.disabled = loading;

  statusText.textContent = loading
    ? "AI is thinking..."
    : "Ready to chat";
}

async function sendMessage() {
  const message = input.value.trim();

  if (!message || isLoading) return;

  if (welcomeScreen && welcomeScreen.isConnected) {
    welcomeScreen.remove();
  }

  addMessage(message, "user");

  input.value = "";
  input.style.height = "auto";

  setLoading(true);

  const loadingMessage = addMessage("Thinking...", "bot");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        history: conversationHistory.slice(-12)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Something went wrong"
      );
    }

    loadingMessage.textContent = data.reply;

    conversationHistory.push(
      { role: "user", content: message },
      { role: "assistant", content: data.reply }
    );

    statusText.textContent =
      `Model: ${data.model || "OpenRouter"}`;

  } catch (error) {
    loadingMessage.textContent =
      `Error: ${error.message}`;

    statusText.textContent = "Request failed";

  } finally {
    isLoading = false;
    sendButton.disabled = false;
    input.disabled = false;
    input.focus();
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height =
    `${Math.min(input.scrollHeight, 160)}px`;
});

document.querySelectorAll(".suggestion").forEach(
  (button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.prompt;
      sendMessage();
    });
  }
);

clearButton.addEventListener("click", () => {
  if (isLoading) return;

  conversationHistory = [];
  chatBox.innerHTML = "";

  const welcome = document.createElement("div");
  welcome.className = "welcome-screen";

  welcome.innerHTML = `
    <div class="welcome-icon">✦</div>
    <h2>How can I help you today?</h2>
    <p>Start a new conversation with Sajid AI.</p>
  `;

  chatBox.appendChild(welcome);

  statusText.textContent = "New conversation";
  input.focus();
});
