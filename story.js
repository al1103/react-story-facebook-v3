// React Story Facebook - Manifest V3
(function () {
  "use strict";

  console.log("[React Story FB] Script injected");

  let EMOJI_LIST = null;
  let checkInterval = null;

  // Check if on stories page
  function isStoriesPage() {
    return window.location.href.includes("/stories");
  }

  // Load emoji with retry
  async function loadEmoji(retries = 3) {
    if (EMOJI_LIST) return EMOJI_LIST;

    for (let i = 0; i < retries; i++) {
      try {
        const emojiJson = await fetch(chrome.runtime.getURL("db/emoji.json"));
        EMOJI_LIST = await emojiJson.json();
        console.log("[React Story FB] Emoji loaded:", EMOJI_LIST.length);
        return EMOJI_LIST;
      } catch (e) {
        console.error(
          "[React Story FB] Error loading emoji (attempt " + (i + 1) + "):",
          e,
        );
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    return null;
  }

  async function init() {
    if (!isStoriesPage()) {
      // Remove button if not on stories page
      const oldContainer = document.querySelector(".react-story-fb-container");
      if (oldContainer) oldContainer.remove();
      return;
    }

    // Check if button already exists
    const existingContainer = document.querySelector(
      ".react-story-fb-container",
    );
    if (existingContainer) {
      console.log("[React Story FB] Button already exists");
      return;
    }

    console.log("[React Story FB] Initializing on stories page...");

    const emojis = await loadEmoji();
    if (!emojis) {
      console.error("[React Story FB] Could not load emoji after retries");
      return;
    }

    createFloatingButton(emojis);
  }

  function createFloatingButton(EMOJI_LIST) {
    const fb_dtsg = getFbdtsg();
    const user_id = getUserId();
    console.log("[React Story FB] User info:", {
      fb_dtsg: fb_dtsg ? "found" : "not found",
      user_id,
    });

    // Create floating container
    const container = document.createElement("div");
    container.className = "react-story-fb-container";
    container.style.cssText = `
            position: fixed;
            bottom: 100px;
            right: 30px;
            z-index: 99999;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 10px;
        `;

    // Create MORE button
    const btnReact = document.createElement("div");
    btnReact.textContent = "MORE 😊";
    btnReact.className = "btn-react";
    btnReact.style.cssText = `
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            cursor: pointer;
            font-weight: bold;
            font-size: 16px;
            user-select: none;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.5);
            transition: transform 0.2s, box-shadow 0.2s;
            text-align: center;
        `;

    // Create emoji picker
    const emojiGroup = document.createElement("div");
    emojiGroup.className = "emoji-group";
    emojiGroup.style.cssText = `
            display: none;
            background: rgba(30, 30, 30, 0.95);
            border-radius: 16px;
            padding: 15px;
            max-height: 350px;
            overflow-y: auto;
            width: 300px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.6);
            backdrop-filter: blur(10px);
        `;

    // Hover effects for button
    btnReact.onmouseenter = () => {
      btnReact.style.transform = "scale(1.05)";
      btnReact.style.boxShadow = "0 6px 20px rgba(102, 126, 234, 0.7)";
    };
    btnReact.onmouseleave = () => {
      btnReact.style.transform = "scale(1)";
      btnReact.style.boxShadow = "0 4px 15px rgba(102, 126, 234, 0.5)";
    };

    // Toggle emoji picker
    btnReact.onclick = function (e) {
      e.stopPropagation();
      const isShown = emojiGroup.style.display === "flex";
      emojiGroup.style.display = isShown ? "none" : "flex";
      emojiGroup.style.flexWrap = "wrap";
      emojiGroup.style.gap = "8px";
      emojiGroup.style.justifyContent = "center";
    };

    // Create emoji items
    EMOJI_LIST.forEach((emoji) => {
      const emojiItem = document.createElement("span");
      emojiItem.className = "emoji-item";
      emojiItem.textContent = emoji.value;
      emojiItem.style.cssText = `
                font-size: 28px;
                cursor: pointer;
                padding: 8px;
                border-radius: 10px;
                transition: background 0.2s, transform 0.2s;
                display: inline-block;
            `;

      emojiItem.onmouseenter = () => {
        emojiItem.style.background = "rgba(255,255,255,0.15)";
        emojiItem.style.transform = "scale(1.3)";
      };
      emojiItem.onmouseleave = () => {
        emojiItem.style.background = "transparent";
        emojiItem.style.transform = "scale(1)";
      };

      emojiItem.onclick = async function (e) {
        e.stopPropagation();
        const storyId = getStoryId();
        console.log("[React Story FB] Found story ID:", storyId);

        if (!storyId) {
          console.error("[React Story FB] Could not find story ID");
          showToast("❌ Không tìm thấy Story ID");
          return;
        }
        if (!fb_dtsg || !user_id) {
          console.error("[React Story FB] Missing fb_dtsg or user_id");
          showToast("❌ Không thể xác thực. Hãy refresh trang.");
          return;
        }
        try {
          console.log(
            "[React Story FB] Sending reaction:",
            emoji.value,
            "to story:",
            storyId,
          );
          btnReact.textContent = "⏳...";
          await reactStory(user_id, fb_dtsg, storyId, emoji.value);
          console.log("[React Story FB] Reaction sent successfully!");
          emojiGroup.style.display = "none";
          btnReact.textContent = "✅ Sent!";
          showToast("✅ Đã gửi " + emoji.value);
          setTimeout(() => {
            btnReact.textContent = "MORE 😊";
          }, 1500);
        } catch (e) {
          console.error("[React Story FB] Error sending reaction:", e);
          btnReact.textContent = "❌ Error";
          showToast("❌ Lỗi gửi reaction");
          setTimeout(() => {
            btnReact.textContent = "MORE 😊";
          }, 1500);
        }
      };

      emojiGroup.appendChild(emojiItem);
    });

    // Assemble container
    container.appendChild(emojiGroup);
    container.appendChild(btnReact);
    document.body.appendChild(container);

    console.log("[React Story FB] Floating button created!");

    // Close emoji picker when clicking outside
    document.addEventListener("click", (e) => {
      if (!container.contains(e.target)) {
        emojiGroup.style.display = "none";
      }
    });
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
            position: fixed;
            bottom: 180px;
            right: 30px;
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 12px 20px;
            border-radius: 10px;
            font-size: 14px;
            z-index: 100000;
            animation: fadeInOut 2s ease;
        `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
  }

  function getStoryId() {
    // Method 1: Get from URL - the base64 encoded part is the story ID
    // URL format: /stories/USER_ID/STORY_ID_BASE64/
    const urlParts = window.location.pathname.split("/");
    console.log("[React Story FB] URL parts:", urlParts);

    // Find the base64 encoded story ID (usually after the user ID)
    for (let i = 0; i < urlParts.length; i++) {
      const part = urlParts[i];
      // Base64 story IDs typically start with "UzpfSVND" or similar
      if (part && part.includes("UzpfSVN")) {
        console.log("[React Story FB] Found base64 story ID in URL:", part);
        return part;
      }
    }

    // Method 2: Try data-id attribute which contains the full story ID
    const storyElements = document.querySelectorAll("[data-id]");
    for (const el of storyElements) {
      const id = el.getAttribute("data-id");
      // Story IDs usually contain "UzpfSVN" when base64 encoded
      if (id) {
        console.log("[React Story FB] Found data-id:", id);
        if (id.includes("UzpfSVN") || id.includes("Story")) {
          return id;
        }
      }
    }

    // Method 3: Look for story ID in any attribute
    const allElements = document.querySelectorAll('[class*="x78zum5"]');
    for (const el of allElements) {
      const dataId = el.getAttribute("data-id");
      if (dataId && dataId.length > 20) {
        console.log("[React Story FB] Found long data-id:", dataId);
        return dataId;
      }
    }

    // Method 4: Search in page HTML for story ID pattern
    const html = document.documentElement.innerHTML;
    const storyIdMatch = html.match(/"story_id":"([^"]+)"/);
    if (storyIdMatch) {
      console.log("[React Story FB] Found story_id in HTML:", storyIdMatch[1]);
      return storyIdMatch[1];
    }

    // Method 5: Try bucket_id from URL params
    const urlParams = new URLSearchParams(window.location.search);
    const bucketId = urlParams.get("bucket_id");
    if (bucketId) {
      console.log("[React Story FB] Found bucket_id:", bucketId);
      return bucketId;
    }

    return null;
  }

  function getFbdtsg() {
    try {
      // Method 1
      const regex = /"DTSGInitialData",\[],\{"token":"(.+?)"/gm;
      const resp = regex.exec(document.documentElement.innerHTML);
      if (resp) return resp[1];

      // Method 2
      const regex2 = /"dtsg":\{"token":"([^"]+)"/;
      const resp2 = regex2.exec(document.documentElement.innerHTML);
      if (resp2) return resp2[1];

      // Method 3
      const regex3 = /\["DTSGInitData",\[],\{"token":"([^"]+)"/;
      const resp3 = regex3.exec(document.documentElement.innerHTML);
      if (resp3) return resp3[1];
    } catch (e) {
      console.error("[React Story FB] Error getting fb_dtsg:", e);
    }
    return null;
  }

  function getUserId() {
    try {
      const regex = /c_user=(\d+)/gm;
      const resp = regex.exec(document.cookie);
      if (resp) return resp[1];
    } catch (e) {
      console.error("[React Story FB] Error getting user_id:", e);
    }
    return null;
  }

  function reactStory(user_id, fb_dtsg, story_id, message) {
    return new Promise(async (resolve, reject) => {
      if (!user_id || !fb_dtsg || !story_id) {
        reject(new Error("Missing required parameters"));
        return;
      }

      const variables = {
        input: {
          lightweight_reaction_actions: {
            offsets: [0],
            reaction: message,
          },
          story_id: story_id,
          story_reply_type: "LIGHT_WEIGHT",
          actor_id: user_id,
          client_mutation_id: Math.floor(Math.random() * 100),
        },
      };

      console.log(
        "[React Story FB] Request variables:",
        JSON.stringify(variables, null, 2),
      );

      const body = new URLSearchParams();
      body.append("av", user_id);
      body.append("__user", user_id);
      body.append("__a", "1");
      body.append("fb_dtsg", fb_dtsg);
      body.append("fb_api_caller_class", "RelayModern");
      body.append("fb_api_req_friendly_name", "useStoriesSendReplyMutation");
      body.append("variables", JSON.stringify(variables));
      body.append("server_timestamps", "true");
      body.append("doc_id", "3769885849805751");

      try {
        const response = await fetch("https://www.facebook.com/api/graphql/", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body,
          credentials: "include",
        });
        const res = await response.json();
        console.log(
          "[React Story FB] API Response:",
          JSON.stringify(res, null, 2),
        );

        if (res.errors) {
          console.error(
            "[React Story FB] API Error details:",
            JSON.stringify(res.errors, null, 2),
          );
          reject(new Error(JSON.stringify(res.errors)));
          return;
        }
        resolve(res);
      } catch (error) {
        console.error("[React Story FB] Fetch error:", error);
        reject(error);
      }
    });
  }

  // Add animation style
  const style = document.createElement("style");
  style.textContent = `
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translateY(10px); }
            20% { opacity: 1; transform: translateY(0); }
            80% { opacity: 1; transform: translateY(0); }
            100% { opacity: 0; transform: translateY(-10px); }
        }
    `;
  document.head.appendChild(style);

  // Initialize immediately
  init();

  // Also check periodically to ensure button exists on stories page
  // This handles SPA navigation better than MutationObserver alone
  setInterval(() => {
    if (isStoriesPage()) {
      const container = document.querySelector(".react-story-fb-container");
      if (!container) {
        console.log("[React Story FB] Button missing, re-creating...");
        init();
      }
    } else {
      const container = document.querySelector(".react-story-fb-container");
      if (container) container.remove();
    }
  }, 2000);

  // Also use MutationObserver for immediate response to URL changes
  let lastUrl = location.href;
  const observer = new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      console.log("[React Story FB] URL changed to:", url);
      setTimeout(init, 300);
    }
  });
  observer.observe(document, { subtree: true, childList: true });

  console.log("[React Story FB] Extension ready!");
})();
