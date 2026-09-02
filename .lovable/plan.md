# Test Send: Refill Alert Email via Resend

## Goal
Prove the refill-alert email pipeline works end-to-end by sending one real test email.

## Background (verified)
- Resend connection "Chandan's Resend" is linked; `RESEND_API_KEY` and `LOVABLE_API_KEY` are available to server code.
- Refill alerts call `sendCaregiverAlert` (src/lib/caregiver-alert.functions.ts) → Lovable gateway → Resend.
- Current sender is `onboarding@resend.dev`, which Resend only delivers to the Resend account owner's own email address.

## Steps
1. Trigger the existing server function once with a refill payload:
   - kind: "refill", a test medication name (e.g. "Paracetamol"), a low-stock message.
   - Recipient: your Resend account owner's email (the only address `onboarding@resend.dev` can reach on the free tier).
2. Read the gateway response:
   - Success → Resend accepted the email; check the inbox.
   - 403 → confirms the free-tier sender restriction; next step is verifying a custom domain in Resend.
3. Report the result and, if delivery is confirmed, the pipeline is production-ready for the owner's address.

## Optional follow-up (not in this plan)
- Verify a custom sender domain in Resend so refill emails can go to any caregiver address.
