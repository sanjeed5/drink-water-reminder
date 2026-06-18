# Drink Water Reminder

Made for my wife ❤️ — a simple Chrome extension to nudge her to drink water and log glasses toward a daily goal.

Everything stays on your device. No account, no sync, no analytics.

![Drink Water Reminder popup](assets/screenshot.png)

## Install

Takes about 2 minutes.

### 1. Download

1. Open this repo on GitHub
2. Click the green **Code** button → **Download ZIP**
3. Unzip (double-click on Mac). You get a folder named `drink-water-reminder-main`

### 2. Add to Chrome

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top-right)
3. Click **Load unpacked**
4. Select the unzipped folder — the one that contains `manifest.json`
5. Pin **Drink Water Reminder** from the puzzle icon in the toolbar

### 3. First-time setup

1. Open the extension popup
2. Tap **Send test notification** — you should see an alert
3. On Mac: **System Settings → Notifications → Google Chrome** → choose **Alerts** (not Banners)

Leave **Reminders on**. When reminded, tap **I drank water** in the popup or **Mark as drank** on the notification.

## Daily use

- **Reminders on** — gentle nudges on a schedule (default every 45 minutes)
- **I drank water** — logs one glass and resets the timer
- **Click a notification** — opens the popup
- Ignored a reminder? You'll get another in about **5 minutes**
- Hit your daily goal (default **8 glasses**) — reminders pause until tomorrow

## Settings (optional)

Open **Settings** in the popup to change:

- How often you're reminded
- Daily glass target
- Active hours (default 8am–10pm)

## Notifications not showing?

1. **System Settings → Notifications → Google Chrome** — use **Alerts**, not Banners
2. Turn off **Do Not Disturb** / Focus
3. Try **Send test notification** in the popup again
