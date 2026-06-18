# Publishing to the Chrome Web Store

## One-time setup

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Pay the **one-time $5** developer registration fee (if you haven't already)
3. Click **New item** → upload `drink-water-reminder.zip` (create it with the script below)

## Build the upload zip

```bash
chmod +x scripts/package-extension.sh
./scripts/package-extension.sh
```

This creates `drink-water-reminder.zip` in the project root with only the files Chrome needs.

## Store listing copy (paste into dashboard)

**Name:** Drink Water Reminder

**Summary (132 chars max):**
```
Friendly water reminders on a schedule. Log glasses, hit your daily goal. Everything stays on your device — no account needed.
```

**Description:**
```
Drink Water Reminder gives you gentle nudges to stay hydrated throughout the day.

• Reminders on a schedule you choose (default every 45 minutes)
• Tap "I drank water" in the popup or on the notification
• Track progress toward a daily glass goal
• Active hours so you're not pinged at night
• Cute mascot and filling-glass progress — warm, not clinical

Everything runs locally in your browser. No account, no sync, no analytics.

Perfect if you want a simple, caring nudge to drink more water during the day.
```

**Category:** Productivity (or Health & Fitness if available)

**Language:** English

**Privacy policy URL:**  
`https://github.com/sanjeed5/drink-water-reminder/blob/main/PRIVACY.md`  
(Replace `sanjeed5` after you push to GitHub.)

## Single purpose

> This extension's single purpose is to remind the user to drink water on a schedule and log daily intake toward a personal goal.

## Permission justifications (if asked)

| Permission | Justification |
|------------|---------------|
| alarms | Schedule reminder intervals in the background |
| notifications | Display sip reminders to the user |
| storage | Save reminder settings and today's count locally |

## Screenshots

Ready-made store screenshots are in `store-assets/`:

- `screenshot-1280x800.jpg` — upload this (or the PNG)
- `screenshot-640x400.jpg` — smaller alternative

To regenerate after UI changes, capture the popup and re-run the resize script or ask in chat.

Upload at least **one** screenshot (1280×800 or 640×400). JPEG or 24-bit PNG, no alpha.

## Visibility

- **Public** — anyone can find it in the store
- **Unlisted** — only people with the direct link can install (good for family)

## After approval

Share the store link with your wife — she clicks **Add to Chrome**. No developer mode needed.

Review usually takes from a few hours to a few days.
