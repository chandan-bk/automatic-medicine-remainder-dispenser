import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

serve(async (req) => {
  const { caregiver_email, patient_name, medication_name } = await req.json()

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: "noreply@maxengine.me",
      to: caregiver_email,
      subject: `Missed Dose Alert - ${patient_name}`,
      html: `<h2>Missed Dose Alert</h2><p>${patient_name} missed their ${medication_name} dose. Please follow up!</p>`
    })
  })

  return new Response(JSON.stringify({ success: true }), { status: 200 })
})
