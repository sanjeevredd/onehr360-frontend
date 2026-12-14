import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_CONTEXT_CHARS = 40_000;

const SYSTEM = `You are OneHr AI, the search assistant inside the OneHr 360 HR portal.
Answer the signed-in user's question using only the portal context in the message.
Keep answers short: one to four sentences, or a brief bullet list when listing people or items.
When the answer lives on a portal page, name that page using its label from the context's "pages" list.
If the context does not hold the answer, say so plainly and point to the most relevant page.
Do not invent numbers, names, dates or policies.`;

export async function POST(req: Request) {
  let body: { query?: unknown; context?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  if (query.length > 500) return NextResponse.json({ error: "Questions are limited to 500 characters." }, { status: 413 });

  const context = JSON.stringify(body.context ?? {});
  if (context.length > MAX_CONTEXT_CHARS) return NextResponse.json({ error: "Search context is too large." }, { status: 413 });

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 1024,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: `<portal_context>\n${context}\n</portal_context>\n\nQuestion: ${query}` }],
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ answer: "I can't help with that question. Try rephrasing it, or use the matches below." });
    }
    const answer = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    return NextResponse.json({ answer: answer || "I couldn't find an answer in the portal data." });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ error: "AI answers aren't configured. Add ANTHROPIC_API_KEY to .env.local and restart the dev server." }, { status: 503 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "OneHr AI is busy right now. Try again in a moment." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error("ai-search API error", error.status, error.message);
      return NextResponse.json({ error: "OneHr AI couldn't answer right now." }, { status: 502 });
    }
    // Missing credentials surface here as a client-side error before any request is sent.
    console.error("ai-search error", error);
    return NextResponse.json({ error: "AI answers aren't configured. Add ANTHROPIC_API_KEY to .env.local and restart the dev server." }, { status: 503 });
  }
}
