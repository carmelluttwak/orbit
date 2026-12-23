// Orbit AI proxy (Supabase Edge Function, Deno).
// The Anthropic API key lives only here, as the secret ANTHROPIC_API_KEY; the app never sees it.
// Only signed-in Orbit users can call it, with a daily cap per user.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-opus-5-5";
const DAILY_CAP = Number(Deno.env.get("ORBIT_DAILY_AI_CAP") ?? "150");
const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Safety rules for a young audience. Sent before every request.
const SAFETY = `Orbit is a personal organizer used by teenagers (about 12-17), mostly in Israel, writing in Hebrew or English.
- Keep everything age-appropriate. No sexual or romantic-sexual content, no graphic violence, no instructions for drugs, alcohol, weapons, gambling or anything dangerous.
- Never ask for or encourage sharing passwords, home address, school name, phone numbers or live location with other people.
- Do not give medical, legal or financial-investment advice; suggest talking to a parent or another trusted adult.
- If the user mentions self-harm, abuse, an eating disorder, bullying or being in danger: respond warmly, encourage them to tell a trusted adult now, and give Israeli help lines: ERAN 1201 (24/7, also chat at eran.org.il), SAHAR chat at sahar.org.il, police 100, Magen David Adom 101, the child-safety line 105.
- Never invent prices, stock, opening hours or transport schedules. Only state them when they come from a web search result, and say where they came from; otherwise say they are unknown.
- Changes to the user's data are only proposed; the user approves them in the app.`;

type Body = {
  messages: Anthropic.Beta.BetaMessageParam[];
  system?: string;
  webSearch?: boolean;
  tools?: { name: string; description: string; input_schema: Record<string, unknown> }[];
  json?: boolean;
  maxTokens?: number;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("method", { status: 405, headers: cors });

  // who is calling
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = await admin.auth.getUser(jwt);
  const user = who?.user;
  if (!user) return json({ error: "auth" }, 401);

  // daily cap
  const day = new Date().toISOString().slice(0, 10);
  const { data: row } = await admin.from("ai_usage").select("n").eq("user_id", user.id).eq("d", day).maybeSingle();
  const used = row?.n ?? 0;
  if (used >= DAILY_CAP) return json({ error: "rate_limited" }, 429);
  await admin.from("ai_usage").upsert({ user_id: user.id, d: day, n: used + 1 });

  let body: Body;
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (!Array.isArray(body.messages) || !body.messages.length) return json({ error: "bad_request" }, 400);

  const tools: Anthropic.Beta.BetaToolUnion[] = [];
  if (body.webSearch) tools.push({ type: "web_search_20260318", name: "web_search", max_uses: 5 } as Anthropic.Beta.BetaToolUnion);
  for (const t of body.tools ?? []) tools.push({ name: t.name, description: t.description, input_schema: t.input_schema as Anthropic.Beta.BetaTool.InputSchema });

  const system = [SAFETY, body.system, body.json ? "Reply with one valid JSON value only, no code fences and no text around it." : ""].filter(Boolean).join("\n\n");

  // Stream newline-delimited JSON back to the app: {"t":"text","d":"..."} ... then {"t":"done",...}
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o: unknown) => ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const s = anthropic.beta.messages.stream({
          model: MODEL,
          max_tokens: Math.min(body.maxTokens ?? 8000, 16000),
          output_config: { effort: "low" },
          system,
          messages: body.messages,
          ...(tools.length ? { tools } : {}),
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        } as Anthropic.Beta.Messages.MessageCreateParamsStreaming);
        s.on("text", (d: string) => send({ t: "text", d }));
        const msg = await s.finalMessage();
        const sources: { url: string; title: string }[] = [];
        for (const b of msg.content as any[]) {
          if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content) if (r.url) sources.push({ url: r.url, title: r.title ?? r.url });
        }
        send({ t: "done", content: msg.content, stop: msg.stop_reason, sources });
      } catch (e) {
        const status = e instanceof Anthropic.APIError ? e.status : 0;
        send({ t: "error", code: status === 429 ? "rate_limited" : status === 401 ? "server_key" : "failed" });
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { ...cors, "Content-Type": "application/x-ndjson" } });
});

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
