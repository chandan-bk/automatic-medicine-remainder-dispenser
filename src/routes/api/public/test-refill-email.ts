import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/test-refill-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend/emails";
        const lovableApiKey = process.env["LOVABLE_API_KEY"];
        const resendApiKey = process.env["RESEND_API_KEY"];
        if (!lovableApiKey || !resendApiKey) {
          return Response.json({ ok: false, error: "Email service not configured" }, { status: 500 });
        }
        const body = (await request.json().catch(() => ({}))) as { to?: string };
        if (!body.to) {
          return Response.json({ ok: false, error: "missing 'to'" }, { status: 400 });
        }
        const response = await fetch(GATEWAY_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${lovableApiKey}`,
            "X-Connection-Api-Key": resendApiKey,
          },
          body: JSON.stringify({
            from: "onboarding@resend.dev",
            to: [body.to],
            subject: "📦 Refill alert: Paracetamol (test)",
            html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
  <h2 style="color:#d97706;">Refill Alert</h2>
  <p>Hi there,</p>
  <p>Low stock for Paracetamol — only 2 tablets left. (This is a test message.)</p>
  <p style="margin-top:24px;font-size:12px;color:#6b7280;">Sent by MedMinder · Smart Medicine Reminder</p>
</body></html>`,
          }),
        });
        const text = await response.text();
        return Response.json({ ok: response.ok, status: response.status, body: text });
      },
    },
  },
});
