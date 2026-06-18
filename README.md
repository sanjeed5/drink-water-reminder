# Drink Water Reminder

Made for my wife ❤️ — a simple Chrome extension to nudge her to drink water and log glasses toward a daily goal.

Everything stays local: no accounts, no sync, no analytics.

## Install from GitHub 

No coding needed. Takes about 2 minutes.

### Step 1 — Download

1. Click the green **Code** button
2. Click **Download ZIP**
3. Unzip the file (double-click on Mac). You get a folder named `drink-water-reminder-main`

### Step 2 — Load in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the **unzipped folder** (`drink-water-reminder-main`) — the one that contains `manifest.json`
5. Pin the extension: puzzle icon in the toolbar → pin **Drink Water Reminder**

### Step 3 — First-time setup (30 seconds)

1. Click the extension icon to open the popup
2. Tap **Send test notification** — you should see an alert
3. On Mac: **System Settings → Notifications → Google Chrome** → set to **Alerts** (not Banners)

Done. Leave **Reminders on** and tap **I drank water** or **Mark as drank** when reminded.

### Install from Chrome Web Store (easiest — once published)

1. Open the store link
2. Click **Add to Chrome**
3. Pin the extension and run **Send test notification** in the popup

No developer mode, no ZIP download. See [PUBLISHING.md](PUBLISHING.md) for how to publish.

## Install (developers)

```bash
git clone https://github.com/sanjeed5/drink-water-reminder.git
cd drink-water-reminder
```

Then `chrome://extensions` → **Developer mode** → **Load unpacked** → select this folder.

## Features

- **On/off toggle** — pause reminders anytime
- **Interval reminders** — notification every N minutes (default 45)
- **Persistent notifications** — stay on screen until you act
- **Follow-up reminders** — ping again every 5 minutes if you don't log a drink
- **"I drank water"** — in the popup or **Mark as drank** on the notification
- **Daily target** — default 8 glasses; resets at midnight
- **Active hours** — default 08:00–22:00
- **Filling glass + mascot** — sleepy / happy / celebrating

## macOS notifications

If reminders don't appear:

1. **System Settings → Notifications → Google Chrome** — use **Alerts**, not Banners
2. Turn off **Do Not Disturb** / Focus
3. Use **Send test notification** in the popup

## How reminders work

```
Reminders ON + inside active hours + below target
  → notification → if ignored, remind again every 5 min
  → after drink: next reminder after your chosen interval

Click notification → opens extension popup
Mark as drank → logs one glass, resets timer
```

## Publish to Chrome Web Store

Full checklist, store copy, and zip script: **[PUBLISHING.md](PUBLISHING.md)**

Quick version:

```bash
chmod +x scripts/package-extension.sh
./scripts/package-extension.sh
```

Upload `drink-water-reminder.zip` at [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).

Privacy policy for the listing: [PRIVACY.md](PRIVACY.md) (host on GitHub and paste the URL).

## License

Private / personal use.