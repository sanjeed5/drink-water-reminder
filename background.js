const ALARM_NAME = "water-reminder";
const NUDGE_ALARM_NAME = "water-nudge";
const CLEAR_PING_ALARM = "clear-permission-ping";
const NOTIFICATION_ID = "water-reminder-notification";
const PERMISSION_PING_ID = "permission-ping";

const REMINDER_TITLES = [
  "Sip time, love 💧",
  "Hydration check!",
  "Your future self says thanks",
  "Little sip break?",
  "Time for a tiny sip 💙",
  "Water o'clock!",
];

const NUDGE_TITLES = [
  "Still waiting on that sip 💧",
  "Gentle reminder — water?",
  "Your droplet misses you",
  "Quick sip when you can?",
];

const DEFAULTS = {
  enabled: true,
  intervalMinutes: 45,
  dailyTarget: 8,
  activeHoursStart: "08:00",
  activeHoursEnd: "22:00",
  todayCount: 0,
  lastResetDate: "",
  pendingReminderSince: null,
  nudgeCount: 0,
  onboardingComplete: false,
};

const MIN_INTERVAL = 5;
const MAX_INTERVAL = 240;
const NUDGE_INTERVAL_MINUTES = 5;

function todayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseTimeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesSinceMidnight(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

function isValidActiveHours(startStr, endStr) {
  return parseTimeToMinutes(endStr) > parseTimeToMinutes(startStr);
}

function isWithinActiveHours(startStr, endStr, date = new Date()) {
  if (!isValidActiveHours(startStr, endStr)) return false;
  const now = minutesSinceMidnight(date);
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  return now >= start && now < end;
}

function getActiveWindowMinutes(startStr, endStr) {
  return parseTimeToMinutes(endStr) - parseTimeToMinutes(startStr);
}

function getElapsedActiveMinutesToday(startStr, endStr, date = new Date()) {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  const now = minutesSinceMidnight(date);
  if (now <= start) return 0;
  if (now >= end) return end - start;
  return now - start;
}

function getExpectedCount(state, date = new Date()) {
  const totalActive = getActiveWindowMinutes(
    state.activeHoursStart,
    state.activeHoursEnd
  );
  if (totalActive <= 0) return 0;
  const elapsed = getElapsedActiveMinutesToday(
    state.activeHoursStart,
    state.activeHoursEnd,
    date
  );
  return (state.dailyTarget * elapsed) / totalActive;
}

function clampInterval(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value)) return DEFAULTS.intervalMinutes;
  return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, value));
}

function randomReminderTitle() {
  return REMINDER_TITLES[Math.floor(Math.random() * REMINDER_TITLES.length)];
}

function nudgeTitle(nudgeCount) {
  return NUDGE_TITLES[(nudgeCount - 1) % NUDGE_TITLES.length];
}

async function getState() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

async function saveState(partial) {
  await chrome.storage.local.set(partial);
}

async function resetDailyIfNeeded(state) {
  const today = todayDateString();
  if (state.lastResetDate === today) return state;

  await saveState({
    todayCount: 0,
    lastResetDate: today,
    pendingReminderSince: null,
    nudgeCount: 0,
  });
  await chrome.alarms.clear(NUDGE_ALARM_NAME);
  return {
    ...state,
    todayCount: 0,
    lastResetDate: today,
    pendingReminderSince: null,
    nudgeCount: 0,
  };
}

function msUntilNextActiveStart(startStr, endStr, date = new Date()) {
  const start = parseTimeToMinutes(startStr);
  const now = minutesSinceMidnight(date);
  const end = parseTimeToMinutes(endStr);

  const next = new Date(date);
  next.setSeconds(0, 0);

  if (now < start) {
    next.setHours(Math.floor(start / 60), start % 60, 0, 0);
    return next.getTime() - date.getTime();
  }

  next.setDate(next.getDate() + 1);
  next.setHours(Math.floor(start / 60), start % 60, 0, 0);
  return next.getTime() - date.getTime();
}

async function clearReminderAlarm() {
  await chrome.alarms.clear(ALARM_NAME);
}

async function clearNudgeAlarm() {
  await chrome.alarms.clear(NUDGE_ALARM_NAME);
}

async function createAlarm(name, alarmInfo) {
  // Await so MV3 service workers don't terminate before the alarm is registered.
  await chrome.alarms.create(name, alarmInfo);
}

async function clearPendingReminder() {
  await saveState({ pendingReminderSince: null, nudgeCount: 0 });
  await clearNudgeAlarm();
}

function withoutPendingReminder(state) {
  return { ...state, pendingReminderSince: null, nudgeCount: 0 };
}

function targetReached(state) {
  return state.todayCount >= state.dailyTarget;
}

function shouldSendReminder(state) {
  if (!state.enabled) return false;
  if (targetReached(state)) return false;
  if (!isWithinActiveHours(state.activeHoursStart, state.activeHoursEnd)) {
    return false;
  }
  return true;
}

async function scheduleWakeAtNextActiveStart(state) {
  await clearReminderAlarm();
  if (!state.enabled) return;

  const delayMs = msUntilNextActiveStart(
    state.activeHoursStart,
    state.activeHoursEnd
  );
  if (delayMs > 0) {
    await createAlarm(ALARM_NAME, { when: Date.now() + delayMs });
  }
}

async function scheduleMainInterval(state) {
  if (!state.enabled) {
    await clearReminderAlarm();
    return;
  }

  // While a reminder is waiting for "Mark as drank", leave the main alarm alone.
  // Never clear-then-bail: that used to wipe the only remaining schedule.
  if (state.pendingReminderSince) return;

  await clearReminderAlarm();

  const now = new Date();
  if (targetReached(state)) {
    await scheduleWakeAtNextActiveStart(state);
    return;
  }

  if (!isWithinActiveHours(state.activeHoursStart, state.activeHoursEnd, now)) {
    await scheduleWakeAtNextActiveStart(state);
    return;
  }

  const interval = clampInterval(state.intervalMinutes);
  await createAlarm(ALARM_NAME, { delayInMinutes: interval });
}

function createNotification(options) {
  return new Promise((resolve, reject) => {
    chrome.notifications.create(NOTIFICATION_ID, options, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve();
    });
  });
}

async function showReminderNotification(state, { nudge = 0 } = {}) {
  const title = nudge > 0 ? nudgeTitle(nudge) : randomReminderTitle();
  const message = `${state.todayCount} of ${state.dailyTarget} today`;

  await createNotification({
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon128.png"),
    title,
    message,
    buttons: [{ title: "Mark as drank" }],
    requireInteraction: true,
    priority: 2,
  });
}

async function startReminderCycle() {
  await saveState({
    pendingReminderSince: Date.now(),
    nudgeCount: 0,
  });
  const state = await getState();
  await scheduleNudgeAlarm(state);
}

async function scheduleNudgeAlarm(state) {
  await clearNudgeAlarm();
  if (!state.pendingReminderSince) return;

  if (!shouldSendReminder(state)) {
    await clearPendingReminder();
    await scheduleMainInterval(withoutPendingReminder(state));
    return;
  }

  await createAlarm(NUDGE_ALARM_NAME, {
    delayInMinutes: NUDGE_INTERVAL_MINUTES,
  });
}

async function handleNudgeAlarm() {
  let state = await getState();
  state = await resetDailyIfNeeded(state);

  if (!state.pendingReminderSince || !shouldSendReminder(state)) {
    await clearPendingReminder();
    await scheduleMainInterval(withoutPendingReminder(state));
    return;
  }

  const newCount = (state.nudgeCount || 0) + 1;
  await saveState({ nudgeCount: newCount });
  state.nudgeCount = newCount;

  try {
    await showReminderNotification(state, { nudge: newCount });
  } catch {
    // Keep nudge chain alive even if notification fails.
  }

  await scheduleNudgeAlarm(state);
}

async function recordDrink() {
  let state = await getState();
  state = await resetDailyIfNeeded(state);

  const todayCount = state.todayCount + 1;
  await saveState({ todayCount });
  state.todayCount = todayCount;

  await clearPendingReminder();
  await chrome.notifications.clear(NOTIFICATION_ID);
  state = withoutPendingReminder(state);

  if (state.enabled) {
    await scheduleMainInterval(state);
  }

  return state;
}

async function syncAlarmsFromState() {
  let state = await getState();
  state = await resetDailyIfNeeded(state);

  if (!state.enabled) {
    await clearReminderAlarm();
    await clearNudgeAlarm();
    return state;
  }

  const mainAlarm = await chrome.alarms.get(ALARM_NAME);
  const nudgeAlarm = await chrome.alarms.get(NUDGE_ALARM_NAME);

  if (state.pendingReminderSince) {
    // Pending reminders ride the nudge chain; drop a stray main alarm if any.
    if (mainAlarm) {
      await clearReminderAlarm();
    }
    if (!nudgeAlarm) {
      await scheduleNudgeAlarm(state);
    }
    return state;
  }

  if (!mainAlarm) {
    await scheduleMainInterval(state);
  }

  return state;
}

let alarmSyncInFlight = null;

function ensureAlarmsSynced() {
  if (!alarmSyncInFlight) {
    alarmSyncInFlight = syncAlarmsFromState().finally(() => {
      alarmSyncInFlight = null;
    });
  }
  return alarmSyncInFlight;
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await getState();
  const today = todayDateString();
  if (!state.lastResetDate) {
    await saveState({ lastResetDate: today });
  }
  void ensureAlarmsSynced();
});

chrome.runtime.onStartup.addListener(() => {
  void ensureAlarmsSynced();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === CLEAR_PING_ALARM) {
    await chrome.notifications.clear(PERMISSION_PING_ID);
    return;
  }

  if (alarm.name === NUDGE_ALARM_NAME) {
    await handleNudgeAlarm();
    return;
  }

  if (alarm.name !== ALARM_NAME) return;

  let state = await getState();
  state = await resetDailyIfNeeded(state);

  if (!shouldSendReminder(state)) {
    await scheduleMainInterval(state);
    return;
  }

  try {
    await showReminderNotification(state);
  } catch {
    // Always continue the reminder chain.
  }

  await startReminderCycle();
});

async function openExtensionPopup() {
  if (!chrome.action?.openPopup) return;
  try {
    await chrome.action.openPopup();
  } catch {
    // May fail if popup already open or no focused window.
  }
}

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  if (notificationId !== NOTIFICATION_ID || buttonIndex !== 0) return;
  await recordDrink();
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  if (notificationId !== NOTIFICATION_ID && notificationId !== PERMISSION_PING_ID) {
    return;
  }
  await openExtensionPopup();
});

chrome.notifications.onClosed.addListener(async (notificationId) => {
  if (notificationId !== NOTIFICATION_ID) return;
  const state = await getState();
  if (!state.pendingReminderSince) return;
  await scheduleNudgeAlarm(state);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case "GET_STATE": {
        let state = await getState();
        state = await resetDailyIfNeeded(state);
        sendResponse({
          state,
          expectedCount: getExpectedCount(state),
          withinActiveHours: isWithinActiveHours(
            state.activeHoursStart,
            state.activeHoursEnd
          ),
        });
        break;
      }
      case "SET_ENABLED": {
        await saveState({ enabled: message.enabled });
        let state = await getState();
        state = await resetDailyIfNeeded(state);
        if (message.enabled) {
          await scheduleMainInterval(state);
        } else {
          await clearReminderAlarm();
          await clearPendingReminder();
          await chrome.notifications.clear(NOTIFICATION_ID);
        }
        sendResponse({ ok: true });
        break;
      }
      case "RECORD_DRINK": {
        const state = await recordDrink();
        sendResponse({
          state,
          expectedCount: getExpectedCount(state),
          withinActiveHours: isWithinActiveHours(
            state.activeHoursStart,
            state.activeHoursEnd
          ),
          celebrating: targetReached(state),
        });
        break;
      }
      case "UPDATE_SETTINGS": {
        const current = await getState();
        const start =
          message.activeHoursStart !== undefined
            ? message.activeHoursStart
            : current.activeHoursStart;
        const end =
          message.activeHoursEnd !== undefined
            ? message.activeHoursEnd
            : current.activeHoursEnd;

        if (!isValidActiveHours(start, end)) {
          sendResponse({
            ok: false,
            error: "Active end time must be after start time.",
          });
          break;
        }

        const partial = {};
        if (message.intervalMinutes !== undefined) {
          partial.intervalMinutes = clampInterval(message.intervalMinutes);
        }
        if (message.dailyTarget !== undefined) {
          partial.dailyTarget = Math.max(1, Math.min(20, message.dailyTarget));
        }
        if (message.activeHoursStart !== undefined) {
          partial.activeHoursStart = message.activeHoursStart;
        }
        if (message.activeHoursEnd !== undefined) {
          partial.activeHoursEnd = message.activeHoursEnd;
        }

        await saveState(partial);
        let state = await getState();
        state = await resetDailyIfNeeded(state);
        if (state.enabled) {
          if (state.pendingReminderSince) {
            await scheduleNudgeAlarm(state);
          } else {
            await scheduleMainInterval(state);
          }
        }
        sendResponse({ ok: true, state });
        break;
      }
      case "CHECK_NOTIFICATIONS": {
        const stored = await chrome.storage.local.get({
          onboardingComplete: false,
        });
        chrome.notifications.getPermissionLevel((level) => {
          sendResponse({
            level,
            onboardingComplete: stored.onboardingComplete,
          });
        });
        return true;
      }
      case "REQUEST_NOTIFICATIONS": {
        chrome.notifications.create(
          PERMISSION_PING_ID,
          {
            type: "basic",
            iconUrl: chrome.runtime.getURL("icons/icon128.png"),
            title: "You're all set 💧",
            message: "Reminders will show up like this when it's sip time.",
            priority: 1,
          },
          async () => {
            const failed = Boolean(chrome.runtime.lastError);
            if (!failed) {
              await saveState({ onboardingComplete: true });
              await chrome.alarms.clear(CLEAR_PING_ALARM);
              await createAlarm(CLEAR_PING_ALARM, {
                when: Date.now() + 4000,
              });
            }
            chrome.notifications.getPermissionLevel((level) => {
              sendResponse({ level, ok: !failed });
            });
          }
        );
        return true;
      }
      case "RESYNC_ALARMS": {
        const state = await syncAlarmsFromState();
        sendResponse({ state });
        break;
      }
      default:
        sendResponse({ error: "Unknown message" });
        break;
    }
  })();
  return true;
});

void ensureAlarmsSynced();
