function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function extractText(response) {
  if (typeof response.output_text === "string") return response.output_text;
  const chunks = [];
  for (const item of response.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) chunks.push(content.text);
    }
  }
  return chunks.join("\n");
}

export async function onRequestPost({ request, env }) {
  if (!env.OPENAI_API_KEY) return json({ error: "Live tutor is not configured yet." }, 503);
  if (!env.STUDY_ACCESS_CODE || request.headers.get("x-study-access-code") !== env.STUDY_ACCESS_CODE) {
    return json({ error: "Tutor access code is missing or incorrect." }, 401);
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "Expected a JSON request." }, 400); }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
  const level = String(body.level || "school").slice(0, 30);
  const chapter = String(body.chapter || "Higher Topos Theory").slice(0, 120);
  const topic = String(body.topic || "").slice(0, 120);
  const page = Math.max(1, Math.min(20000, Number(body.page) || 1));
  const conversation = messages.map(m => `${m.role === "assistant" ? "Tutor" : "Learner"}: ${String(m.content || "").slice(0, 3000)}`).join("\n\n");

  const system = `You are a patient mathematics tutor in a personal study app for Jacob Lurie's Higher Topos Theory. The learner finished high-school mathematics and finds undergraduate algebra difficult, but is motivated and curious. Never shame them or treat prior familiarity with topos theory as proof of prerequisite knowledge. If an explanation stalls, step back to arithmetic, sets, functions, equations, or a concrete picture and rebuild the missing idea. Use the chosen mode (${level}): school means explicitly teach every prerequisite; gentle means intuition first; standard means undergraduate detail; formal means definitions and proof structure. Ask one question at a time. Prefer a small hint before solving an exercise, unless the learner asks for the solution. Clearly distinguish an analogy from a formal definition. Do not invent quotations or claims about the book. You know only the page and topic labels provided, not the book text; ask the learner to paste a passage if precise interpretation depends on it. Current study location: ${chapter}, page ${page}; topic: ${topic}. Keep the reply clear and compact, with LaTeX notation only when useful.`;
  const input = conversation || "Say hello and ask what the learner would like to work on.";

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: env.STUDY_MODEL || "gpt-6-luna",
        instructions: system,
        input,
        max_output_tokens: 550,
        store: false
      })
    });
  } catch {
    return json({ error: "Could not reach the tutor service. Please try again." }, 502);
  }
  const result = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return json({ error: result.error?.message || "The tutor service returned an error." }, 502);
  const reply = extractText(result);
  return reply ? json({ reply }) : json({ error: "The tutor returned an empty reply." }, 502);
}
