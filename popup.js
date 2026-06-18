const enabledToggle = document.getElementById("enabled-toggle");
const toggleLabel = document.getElementById("toggle-label");
const drinkBtn = document.getElementById("drink-btn");
const countLabel = document.getElementById("count-label");
const statusLine = document.getElementById("status-line");
const waterLevel = document.getElementById("water-level");
const waterSurface = document.getElementById("water-surface");
const heroCard = document.querySelector(".hero-card");
const mascotWrap = document.getElementById("mascot-wrap");
const mascotImg = document.getElementById("mascot-img");
const settingsError = document.getElementById("settings-error");

const MASCOT_IMAGES = {
  happy: "assets/mascot-happy.png",
  sleepy: "assets/mascot-sleepy.png",
  celebrate: "assets/mascot-celebrate.png",
};
const confetti = document.getElementById("confetti");
const notifBanner = document.getElementById("notif-banner");
const notifBannerText = document.getElementById("notif-banner-text");
const enableNotifsBtn = document.getElementById("enable-notifs");

const intervalInput = document.getElementById("interval-input");
const targetInput = document.getElementById("target-input");
const startInput = document.getElementById("start-input");
const endInput = document.getElementById("end-input");

const GLASS_BOTTOM = 150;
const GLASS_HEIGHT = GLASS_BOTTOM - 30;

const STATUS_MESSAGES = {
  celebrate: "You did it today 🎉",
  happy: ["Nice sip!", "On track 💙", "Keep glowing!"],
  sleepy: ["Gentle nudge time", "A little sip?", "Your body will thank you"],
  off: "Reminders are paused",
  outside: "Resting until active hours",
};

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response ?? { ok: false, error: "No response from background." });
    });
  });
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function updateWaterLevel(count, target) {
  const ratio = Math.min(count / target, 1);
  const height = GLASS_HEIGHT * ratio;
  const y = GLASS_BOTTOM - height;
  waterLevel.setAttribute("y", String(y));
  waterLevel.setAttribute("height", String(height));

  if (waterSurface) {
    if (height > 4) {
      waterSurface.setAttribute("cy", String(y));
      waterSurface.classList.add("visible");
    } else {
      waterSurface.classList.remove("visible");
    }
  }
}

function setToggleLabel(enabled) {
  if (toggleLabel) {
    toggleLabel.textContent = enabled ? "Reminders on" : "Reminders off";
  }
  if (heroCard) {
    heroCard.classList.toggle("is-paused", !enabled);
  }
}

function setMascotMood(mood) {
  mascotWrap.classList.remove("mood-happy", "mood-sleepy", "mood-celebrate");

  let imageKey = "happy";
  if (mood === "celebrate") {
    mascotWrap.classList.add("mood-celebrate");
    imageKey = "celebrate";
  } else if (mood === "happy") {
    mascotWrap.classList.add("mood-happy");
    imageKey = "happy";
  } else if (mood === "sleepy") {
    mascotWrap.classList.add("mood-sleepy");
    imageKey = "sleepy";
  }

  mascotImg.src = MASCOT_IMAGES[imageKey];
}

function showConfetti() {
  confetti.innerHTML = "";
  confetti.classList.remove("hidden");
  const colors = ["#3b82f6", "#fb923c", "#f472b6", "#34d399"];

  for (let i = 0; i < 18; i += 1) {
    const piece = document.createElement("span");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    confetti.appendChild(piece);
  }

  window.setTimeout(() => {
    confetti.classList.add("hidden");
    confetti.innerHTML = "";
  }, 1600);
}

function updateUI({ state, expectedCount, withinActiveHours, celebrating }) {
  if (!state) return;

  enabledToggle.checked = state.enabled;
  setToggleLabel(state.enabled);
  intervalInput.value = String(state.intervalMinutes);
  targetInput.value = String(state.dailyTarget);
  startInput.value = state.activeHoursStart;
  endInput.value = state.activeHoursEnd;

  countLabel.textContent = `${state.todayCount} of ${state.dailyTarget} glasses today`;
  updateWaterLevel(state.todayCount, state.dailyTarget);

  if (!state.enabled) {
    statusLine.textContent = STATUS_MESSAGES.off;
    setMascotMood("sleepy");
    return;
  }

  if (!withinActiveHours) {
    statusLine.textContent = STATUS_MESSAGES.outside;
    setMascotMood("sleepy");
    return;
  }

  if (celebrating || state.todayCount >= state.dailyTarget) {
    statusLine.textContent = STATUS_MESSAGES.celebrate;
    setMascotMood("celebrate");
    return;
  }

  if (state.todayCount >= expectedCount) {
    statusLine.textContent = pickRandom(STATUS_MESSAGES.happy);
    setMascotMood("happy");
  } else {
    statusLine.textContent = pickRandom(STATUS_MESSAGES.sleepy);
    setMascotMood("sleepy");
  }
}

async function refreshUI() {
  const response = await sendMessage({ type: "GET_STATE" });
  if (!response.state) {
    statusLine.textContent = "Couldn't reach the extension background.";
    return;
  }

  updateUI({
    state: response.state,
    expectedCount: response.expectedCount,
    withinActiveHours: response.withinActiveHours,
    celebrating: response.state.todayCount >= response.state.dailyTarget,
  });
}

async function checkNotifications() {
  const response = await sendMessage({ type: "CHECK_NOTIFICATIONS" });
  if (!response || response.error) return;

  const { level, onboardingComplete } = response;

  if (level === "granted" && onboardingComplete) {
    notifBanner.classList.add("hidden");
    return;
  }

  notifBanner.classList.remove("hidden");

  if (level === "granted") {
    notifBannerText.textContent =
      "Chrome already allowed notifications at install. Send a test to make sure they show up on this Mac.";
    enableNotifsBtn.textContent = "Send test notification";
  } else {
    notifBannerText.textContent =
      "Notifications are blocked. Allow them in chrome://extensions → Drink Water Reminder → Details.";
    enableNotifsBtn.textContent = "Try again";
  }
}

async function saveSettings() {
  settingsError.textContent = "";
  settingsError.classList.add("hidden");

  const interval = Number(intervalInput.value);
  const target = Number(targetInput.value);

  if (!Number.isFinite(interval) || !Number.isFinite(target)) {
    return;
  }

  const response = await sendMessage({
    type: "UPDATE_SETTINGS",
    intervalMinutes: interval,
    dailyTarget: target,
    activeHoursStart: startInput.value,
    activeHoursEnd: endInput.value,
  });

  if (!response.ok) {
    settingsError.textContent = response.error ?? "Couldn't save settings.";
    settingsError.classList.remove("hidden");
    return;
  }

  await refreshUI();
}

enabledToggle.addEventListener("change", async () => {
  await sendMessage({
    type: "SET_ENABLED",
    enabled: enabledToggle.checked,
  });
  await refreshUI();
});

drinkBtn.addEventListener("click", async () => {
  const response = await sendMessage({ type: "RECORD_DRINK" });
  if (!response.state) {
    statusLine.textContent = "Couldn't log that drink. Try again.";
    return;
  }

  const celebrating =
    response.celebrating ||
    response.state.todayCount >= response.state.dailyTarget;

  updateUI({
    state: response.state,
    expectedCount: response.expectedCount,
    withinActiveHours: response.withinActiveHours,
    celebrating,
  });

  if (celebrating && response.state.todayCount === response.state.dailyTarget) {
    showConfetti();
  }
});

enableNotifsBtn.addEventListener("click", async () => {
  const result = await sendMessage({ type: "REQUEST_NOTIFICATIONS" });
  if (!result.ok) {
    notifBannerText.textContent =
      "That didn't go through. On Mac, also check System Settings → Notifications → Google Chrome.";
    return;
  }
  await checkNotifications();
});

intervalInput.addEventListener("change", saveSettings);
targetInput.addEventListener("change", saveSettings);
startInput.addEventListener("change", saveSettings);
endInput.addEventListener("change", saveSettings);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    saveSettings();
  }
});

(async function init() {
  await sendMessage({ type: "RESYNC_ALARMS" });
  await refreshUI();
  await checkNotifications();
})();
