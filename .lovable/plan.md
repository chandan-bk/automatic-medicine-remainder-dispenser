# Connect Resend for Caregiver Alerts

## Goal
Link the existing Resend workspace connection to the project and wire it up so missed-dose and refill caregiver alerts are sent as real emails to the caregiver's address.

## Why Resend
- You already have a Resend connection in your workspace.
- Resend has a generous free tier (3,000 emails/month), which covers caregiver alerts for a demo or early users at no cost.

## Plan

1. Link Resend to the project
   - Connect the existing Resend workspace connection so the `RESEND_API_KEY` secret becomes available in the app backend.

2. Verify secrets and environment
   - Confirm the Resend connection key and `LOVABLE_API_KEY` are available to server code.

3. Add a server function to send caregiver alerts
   - Create a thin `createServerFn` that takes the caregiver email, alert type, medication name, and message.
   - Validate the input.
   - Call Resend through the Lovable connector gateway (`https://connector-gateway.lovable.dev/resend/emails`) using the linked connection key.
   - Handle errors and return a clear result.

4. Update the alert flow
   - Replace the current `care-store.ts` fire-and-forget dummy call to `/lovable/email/transactional/send` with a call to the new server function.
   - Keep the local alert log so the app still shows a history even if the email fails.

5. Test the integration
   - Trigger a test missed-dose alert in the app.
   - Verify the email reaches the caregiver inbox and the alert log updates.

## Outcome
Caregivers will receive real email notifications when a dose is missed or stock is low, using your free Resend quota.

## Next choice after this
- If you want branded sender email, we can add a custom domain later (optional, not required for Resend free-tier testing).
