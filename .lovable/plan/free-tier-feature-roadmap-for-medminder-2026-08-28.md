# Free-Tier Feature Roadmap for MedMinder

## Goal
Add high-impact application features that stay within the Lovable Cloud free tier and free third-party add-ons (Resend emails, Telegram bots, browser APIs). Keep hardware integration Bluetooth-ready without building the full ESP32 protocol yet.

## Decisions from clarification
- **Focus**: Application-side features first; hardware Bluetooth integration left as a ready-to-wire placeholder.
- **Free scope**: Lovable Cloud + free add-ons only.
- **Effort**: Mix of quick wins and bigger roadmap items, ordered by impact.

## Quick wins (single turn each)

### 1. Push notification reminders (free, browser-native)
- Use the Web Push API + a service worker.
- Trigger local scheduled notifications for upcoming doses even when the tab is closed.
- Falls back to the existing loud alarm if permission is denied.
- No third-party cost.

### 2. "Taken late" and snooze tracking
- Record whether a dose was taken on time, late, or missed in `dose_logs`.
- Add a "Snooze 10 min" button to the missed-dose alarm.
- Update adherence charts to show late vs. missed.
- Improves the accuracy of caregiver alerts and reports.

### 3. Medication scheduling by days of the week
- Add a `days` bitmask/array to the `medications` table.
- Filter today's schedule so weekend-only or every-other-day meds do not appear daily.
- Reduces false refill/missed-dose alerts.

### 4. Refill prediction
- Compute estimated refill date from stock and daily frequency.
- Show "Refill by Aug 30" on each med card.
- Trigger caregiver refill alert only when stock is low and refill date is near.

### 5. Medication notes & side-effects log
- Add a per-medication notes section and a simple side-effects/events log.
- Useful for doctor visits; stays in the user's own data.

### 6. Patient profile editing
- Make the Profile page editable (name, emergency contact, health conditions, blood group).
- Wire to the existing `profiles` table.
- Low effort but necessary for a real patient app.

## Medium features (1–2 turns each)

### 7. Caregiver dashboard view
- A separate route for a caregiver to view adherence and stock of the linked patient.
- Uses the existing `caregivers` table relationship.
- Optional: read-only public invite link using a secure token.

### 8. Adherence streaks and gamification
- Show a current-streak badge on the home screen (e.g., "7 days on time").
- Add weekly targets and confetti on 100% completion.
- Increases patient engagement without extra cost.

### 9. Telegram caregiver alerts (completely free)
- Add an optional Telegram bot alert channel alongside email.
- Caregiver saves their Telegram handle; the bot sends missed-dose and low-stock messages.
- Zero sending cost and very reliable on mobile.

### 10. Offline-first mode with sync
- Service worker caches the app shell.
- Demo mode plus a small queue of pending DB writes that sync when the user is back online.
- Important for elderly users with unstable connectivity.

## Bigger roadmap items

### 11. Progressive Web App (PWA) packaging
- Add `manifest.json`, icons, and install prompt.
- Makes the mobile app feel native and usable from the home screen.
- Free; required for push notifications and offline mode.

### 12. Bluetooth-ready hardware abstraction layer
- Add a `DeviceConnection` service that detects Web Bluetooth support and shows "Scan for MedMinder dispenser".
- Persist paired device in `devices` table.
- Leave the actual command protocol as stubs so your team can wire ESP32 later without re-architecting the app.

### 13. Health vitals log
- New table for blood pressure, glucose, weight, temperature.
- Simple form + timeline chart.
- Useful context for medication adherence.

### 14. Doctor/appointment reminders
- Add an `appointments` table with push/email reminders.
- Export appointment + medication summary as a shareable PDF/image for doctor visits.

## Cost summary
| Feature | Cost |
|--------|------|
| Push, PWA, offline, browser APIs | Free |
| DB tables on Lovable Cloud | Included in free tier |
| Resend email alerts | Already wired; 3,000 emails/month free |
| Telegram bot alerts | Free |
| Charts and UI polish | Free |

## Recommended order
1. Patient profile editing + medication day scheduling (foundational).
2. Refill prediction + late/snooze tracking (improves existing alarm/alert flow).
3. Push notification reminders + PWA packaging (biggest perceived app value).
4. Telegram alerts as a free backup to email.
5. Bluetooth-ready placeholder + caregiver dashboard.

## Outcome
The app becomes a more complete, patient-safe medication companion without paying for SMS, paid APIs, or extra hardware cloud services. Everything listed fits within the Lovable Cloud free tier and free add-ons.
