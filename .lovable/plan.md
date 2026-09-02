# Rename MedMinder → TabletTime

Rename the app everywhere "MedMinder" appears, so the product is branded **TabletTime** across UI, metadata, and backend-facing strings.

## Changes

1. **Global find-and-replace** across all source files (14 files found):
   - `src/routes/__root.tsx` — page titles, meta description, og:title, Twitter tags
   - `src/routes/index.tsx` — head metadata (title, description, og tags)
   - `src/routes/login.tsx`, `profile.tsx`, `simulator.tsx` — visible branding
   - `src/components/PhoneSimView.tsx`, `VoiceAssistant.tsx` — UI labels
   - `src/lib/med-store.ts`, `care-store.ts`, `caregiver-alert.functions.ts`, `dispenser-bus.ts`, `demo.ts` — storage keys (`medminder.*` → `tablettime.*`), demo email, alert email copy
   - `src/routes/api/voice-chat.ts` — assistant system prompt name
   - Replace both `MedMinder` → `TabletTime` and lowercase keys `medminder` → `tablettime`

2. **localStorage keys** (`medminder.demo`, etc.) get renamed — noted in-code; demo users' old local state resets once, which is harmless for a demo prototype.

3. **Skip**: the old Supabase migration file (`supabase/migrations/20260615...sql`) — applied migrations must not be edited; it only contains a comment/name string, not live data. No database rows or table names change.

4. **Verify**: rebuild and confirm no remaining `MedMinder` references outside the migration archive; check build log is clean.

## Note

Changing the app name does not update the published URL (`dispense.lovable.app`) or the Resend sender domain — those are separate. Tell me if you'd like a custom domain too.
