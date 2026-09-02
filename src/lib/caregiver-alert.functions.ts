import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const sendCaregiverAlert = createServerFn({ method: "POST" })
  .inputValidator((data) => {
    const schema = z.object({
      to: z.string().email(),
      caregiverName: z.string().optional().default(""),
      medName: z.string().min(1),
      message: z.string().min(1),
      kind: z.enum(["missed", "refill"]),
    });
    return schema.parse(data);
  })
  .handler(async ({ data }) => {
    const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend/emails";
    const lovableApiKey = process.env["LOVABLE_API_KEY"];
    const resendApiKey = process.env["RESEND_API_KEY"];

    if (!lovableApiKey || !resendApiKey) {
      return { ok: false, error: "Email service not configured" };
    }

    const subject =
      data.kind === "missed"
        ? `🚨 Missed dose alert: ${data.medName}`
        : `📦 Refill alert: ${data.medName}`;

    const titleColor = data.kind === "missed" ? "#e11d48" : "#d97706";
    const title = data.kind === "missed" ? "Missed Dose Alert" : "Refill Alert";

    const html = `<!DOCTYPE html>
<html>
  <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
    <h2 style="color:${titleColor};">${title}</h2>
    <p>Hi ${data.caregiverName || "there"},</p>
    <p>${data.message}</p>
    <p style="margin-top:24px;font-size:12px;color:#6b7280;">
      Sent by TabletTime · Smart Medicine Reminder
    </p>
  </body>
</html>`;

    try {
      const response = await fetch(GATEWAY_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${lovableApiKey}`,
          "X-Connection-Api-Key": resendApiKey,
        },
        body: JSON.stringify({
          from: "onboarding@resend.dev",
          to: [data.to],
          subject,
          html,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error("Resend gateway error:", response.status, errorBody);
        return { ok: false, error: `Send failed (${response.status}): ${errorBody}` };
      }

      const result = await response.json();
      return { ok: true, result };
    } catch (err) {
      console.error("Resend send exception:", err);
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Unknown error",
      };
    }
  });
