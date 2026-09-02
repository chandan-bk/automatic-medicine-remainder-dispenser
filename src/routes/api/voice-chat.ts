import { createFileRoute } from "@tanstack/react-router";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };
type Body = { messages: ChatMessage[]; medsContext?: string };

export const Route = createFileRoute("/api/voice-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) {
          console.error("[voice-chat] LOVABLE_API_KEY not set");
          return Response.json(
            { error: "AI service not configured. Please set LOVABLE_API_KEY in your environment." },
            { status: 500 }
          );
        }

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch (e) {
          console.error("[voice-chat] JSON parse error:", e);
          return Response.json({ error: "Invalid request format" }, { status: 400 });
        }

        const userMessages = Array.isArray(body.messages) ? body.messages : [];

        const system: ChatMessage = {
          role: "system",
          content: `You are TabletTime Assistant, a warm, concise voice helper for an elderly user using a smart medicine dispenser.
RULES:
- Keep replies SHORT (1-2 sentences, max ~40 words) — they will be spoken aloud.
- Speak naturally, no markdown, no lists, no emojis, no asterisks.
- If the user asks about their medications, schedule, what's next, or what they took, use the data below.
- If unsure, say so plainly and suggest contacting their doctor or caregiver.
- Never give new medical advice or change dosages.

TODAY'S MEDICATION SCHEDULE:
${body.medsContext ?? "(no schedule provided)"}
Current time: ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`,
        };

        try {
          const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Lovable-API-Key": key,
              "X-Lovable-AIG-SDK": "raw-fetch",
            },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [system, ...userMessages].slice(-12),
            }),
          });

          if (!res.ok) {
            const text = await res.text();
            console.error(`[voice-chat] Lovable API error: ${res.status}`, text);
            
            if (res.status === 429) {
              return Response.json(
                { error: "Rate limit reached. Please try again in a moment." },
                { status: 429 }
              );
            }
            if (res.status === 402) {
              return Response.json(
                { error: "AI credits exhausted. Please add credits in your Lovable workspace." },
                { status: 402 }
              );
            }
            if (res.status === 401) {
              return Response.json(
                { error: "Authentication failed. Check your LOVABLE_API_KEY." },
                { status: 401 }
              );
            }
            
            return Response.json(
              { error: text || "AI request failed" },
              { status: 500 }
            );
          }

          const json = (await res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          const reply = json.choices?.[0]?.message?.content?.trim() ?? "Sorry, I didn't catch that.";
          
          return Response.json({ reply });
        } catch (err) {
          console.error("[voice-chat] Exception:", err);
          return Response.json(
            { error: err instanceof Error ? err.message : "Unknown error connecting to AI service" },
            { status: 500 }
          );
        }
      },
    },
  },
});
