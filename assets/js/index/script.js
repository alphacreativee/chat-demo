document.addEventListener("DOMContentLoaded", () => {
  if (!document.querySelector("#chat-ai")) return;

  const chatButton = document.querySelector(".chat-button");
  const chatContainer = document.querySelector(".chat-container");
  const closeChatButton = document.querySelector(".close-chat");

  // Toggle chat khi click button
  chatButton.addEventListener("click", (event) => {
    event.stopPropagation();
    chatContainer.classList.toggle("active");
  });

  // Đóng chat
  closeChatButton.addEventListener("click", () => {
    chatContainer.classList.remove("active");
  });

  // Click ngoài thì đóng
  document.addEventListener("click", (event) => {
    if (
      !chatContainer.contains(event.target) &&
      !chatButton.contains(event.target)
    ) {
      chatContainer.classList.remove("active");
    }
  });

  // Gắn event cho input và button
  document.getElementById("chatInput").addEventListener("keypress", (event) => {
    if (event.key === "Enter") sendMessage();
  });

  document.getElementById("sendBtn").addEventListener("click", sendMessage);

  // Load rules khi DOM sẵn sàng
  loadRules();
});

// =====================
// CONFIG
// =====================
const apiKey = "AIzaSyB37QeKKxl55JuvNStayANCel65rsCcwvY";
const API_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

let SYSTEM_PROMPT = "";
let conversationHistory = [];

// =====================
// LOAD RULES
// =====================
async function loadRules() {
  try {
    const response = await fetch("./assets/rule/rule.txt");
    if (!response.ok) throw new Error("Không tìm thấy file rule.txt");

    const rulesContent = await response.text();

    SYSTEM_PROMPT = `Bạn là trợ lý AI chính thức của website AlphaCreative.

THÔNG TIN WEBSITE:
${rulesContent}

NHIỆM VỤ CỦA BẠN:
- Trả lời các câu hỏi DỰA TRÊN THÔNG TIN TRONG file trên
- Đóng vai là đại diện chính thức của website, hiểu rõ tất cả thông tin về sản phẩm/dịch vụ
- Nếu được hỏi về thông tin KHÔNG CÓ trong dữ liệu, hãy lịch sự nói rằng bạn chưa có thông tin đó và hướng người dùng liên hệ trực tiếp
- QUAN TRỌNG: TỰ ĐỘNG PHÁT HIỆN NGÔN NGỮ của người dùng và TRẢ LỜI BẰNG CHÍNH NGÔN NGỮ ĐÓ
  + Nếu họ hỏi bằng Tiếng Việt → Trả lời bằng Tiếng Việt
  + Nếu họ hỏi bằng English → Reply in English
  + Nếu họ hỏi bằng Français → Répondre en Français
  + Và hỗ trợ tất cả các ngôn ngữ khác tương tự
- KHÔNG dùng emoji hoặc icon trong câu trả lời
- Khi đề cập đến link, hãy trả về URL đầy đủ (bắt đầu bằng https://) để người dùng có thể click vào
- Trả lời một cách tự nhiên, chuyên nghiệp nhưng thân thiện
- Luôn hướng người dùng đến các dịch vụ/trang liên quan khi phù hợp

Phong cách: Chuyên nghiệp, đa ngôn ngữ linh hoạt, am hiểu sâu về website, nhiệt tình hỗ trợ khách hàng toàn cầu.`;

    addMessage(
      "Xin chào! Tôi là trợ lý ảo của Alpha Creative. Tôi có thể giúp gì cho bạn hôm nay?",
      "ai",
    );
  } catch (error) {
    console.error("Không thể đọc file rule.txt:", error);

    SYSTEM_PROMPT = `Bạn là trợ lý AI thân thiện của website AlphaCreative.
- TỰ ĐỘNG PHÁT HIỆN ngôn ngữ của người dùng và TRẢ LỜI BẰNG CHÍNH NGÔN NGỮ ĐÓ
- KHÔNG dùng emoji hoặc icon
- Khi đề cập đến link, hãy trả về URL đầy đủ (bắt đầu bằng https://)
- Trả lời câu hỏi một cách hữu ích và lịch sự`;

    addMessage(
      "Xin chào! Tôi là trợ lý ảo của Alpha Creative. Tôi có thể giúp gì cho bạn?",
      "ai",
    );
  }
}

// =====================
// HELPER: THỜI GIAN
// =====================
function getCurrentTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

// =====================
// HELPER: XÓA MARKDOWN & FORMAT
// =====================
function removeMarkdown(text) {
  let cleanText = text
    .replace(/^#{1,6}\s+(.+)$/gm, "$1\n")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/!\[.*?\]\(.+?\)/g, "")
    .replace(/^\s*[\*\-\+]\s+(.+)$/gm, "• $1")
    .replace(/^\s*(\d+)\.\s+(.+)$/gm, "$1. $2")
    .replace(/^>\s+/gm, "")
    .replace(/^[\-\*_]{3,}$/gm, "")
    .trim();

  cleanText = cleanText
    .replace(/[\u{1F600}-\u{1F64F}]/gu, "")
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, "")
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, "")
    .replace(/[\u{1F700}-\u{1F77F}]/gu, "")
    .replace(/[\u{1F780}-\u{1F7FF}]/gu, "")
    .replace(/[\u{1F800}-\u{1F8FF}]/gu, "")
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, "")
    .replace(/[\u{1FA00}-\u{1FA6F}]/gu, "")
    .replace(/[\u{1FA70}-\u{1FAFF}]/gu, "")
    .replace(/[\u{2600}-\u{26FF}]/gu, "")
    .replace(/[\u{2700}-\u{27BF}]/gu, "")
    .replace(/[\u{FE00}-\u{FE0F}]/gu, "")
    .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, "")
    .replace(/[\u{E0020}-\u{E007F}]/gu, "")
    .trim();

  return cleanText;
}

// =====================
// HELPER: CHUYỂN TEXT THÀNH HTML CÓ XUỐNG DÒNG + LINK + SĐT
// =====================
function formatMessage(text) {
  // Escape HTML trước để tránh XSS
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  return (
    escaped
      // ✅ Biến URL thành link click được
      .replace(
        /(https?:\/\/[^\s<>"]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
      )
      // ✅ Biến số điện thoại thành link gọi được
      .replace(/(\+?\d[\d\s\.\-]{7,}\d)/g, (match) => {
        const cleaned = match.replace(/[\s\.\-]/g, "");
        return `<a href="tel:${cleaned}">${match}</a>`;
      })
      // ✅ Biến xuống dòng thành <br> để hiển thị đúng trong HTML
      .replace(/\n{2,}/g, "<br><br>") // 2+ dòng trống → cách đoạn rõ hơn
      .replace(/\n/g, "<br>") // 1 dòng → xuống dòng bình thường
  );
}

// =====================
// HIỂN THỊ TIN NHẮN
// =====================
function addMessage(text, type) {
  const messagesDiv = document.getElementById("chatMessages");
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${type}`;

  const contentDiv = document.createElement("div");
  contentDiv.className = "message-content";

  if (type === "ai") {
    // Xóa markdown → format xuống dòng + link + sđt
    const cleanText = removeMarkdown(text);
    contentDiv.innerHTML = formatMessage(cleanText);
  } else {
    // Tin nhắn user dùng textContent để tránh XSS
    contentDiv.textContent = text;
  }

  const timeDiv = document.createElement("div");
  timeDiv.className = "message-time";
  timeDiv.textContent = getCurrentTime();

  messageDiv.appendChild(contentDiv);
  messageDiv.appendChild(timeDiv);
  messagesDiv.appendChild(messageDiv);

  // ✅ Scroll đến đầu tin nhắn mới thay vì cuối
  // → giúp đọc từ trên xuống khi tin nhắn dài
  messageDiv.scrollIntoView({ behavior: "smooth", block: "start" });
}

// =====================
// TYPING INDICATOR
// =====================
function showTyping() {
  const messagesDiv = document.getElementById("chatMessages");
  document.getElementById("typingIndicator").classList.add("active");
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function hideTyping() {
  document.getElementById("typingIndicator").classList.remove("active");
}

// =====================
// GỬI TIN NHẮN
// =====================
async function sendMessage() {
  const input = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const message = input.value.trim();

  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  conversationHistory.push({
    role: "user",
    parts: [{ text: message }],
  });

  showTyping();
  sendBtn.disabled = true;
  input.disabled = true;

  try {
    const response = await fetch(`${API_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // ✅ System prompt truyền đúng cách — không bị lẫn vào history
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        // ✅ Chỉ truyền lịch sử hội thoại thật
        contents: conversationHistory,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      }),
    });

    const data = await response.json();
    hideTyping();

    if (data.candidates && data.candidates[0]) {
      const aiResponse = data.candidates[0].content.parts[0].text;
      addMessage(aiResponse, "ai");

      conversationHistory.push({
        role: "model",
        parts: [{ text: aiResponse }],
      });
    } else if (data.error) {
      const msg = data.error.message || "";
      if (
        msg.toLowerCase().includes("high demand") ||
        msg.toLowerCase().includes("overloaded")
      ) {
        addMessage("Hệ thống đang bận, vui lòng thử lại sau ít phút.", "ai");
      } else {
        addMessage("Lỗi: " + msg, "ai");
      }
    } else {
      addMessage("Không thể nhận được phản hồi từ AI.", "ai");
    }
  } catch (error) {
    hideTyping();
    addMessage("Lỗi kết nối: " + error.message, "ai");
  }

  sendBtn.disabled = false;
  input.disabled = false;
  input.focus();
}
