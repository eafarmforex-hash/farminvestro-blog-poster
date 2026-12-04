const MODEL = "gemini-2.5-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
// www is canonical (apex 308-redirects to www), so link www for 0 redirect hops.
const SITE = "https://www.eafarmforex.com";

const LANG_NAME: Record<string, string> = {
  th: "Thai",
  en: "English",
  lo: "Lao",
  vi: "Vietnamese",
  id: "Indonesian",
  tl: "Filipino (Tagalog)",
  tr: "Turkish",
  ar: "Arabic",
  zh: "Simplified Chinese",
};

function buildPrompt(lang: string, topic: string, withLink: boolean): string {
  const name = LANG_NAME[lang] ?? lang;
  const link = `${SITE}/${lang}`;
  const linkLine = withLink
    ? `Where it fits naturally, mention a diversified USDT forex fund that spreads risk across multiple Expert Advisor (EA) strategies, and include exactly ONE contextual backlink as an HTML anchor to ${link} (use <a href="${link}">...</a>) with natural anchor text. Do NOT turn the whole post into an advert.`
    : `Keep it purely educational with NO links or anchors (no <a> tags) and no product promotion.`;
  return [
    `Write a unique, genuinely useful investment-education blog post of 600-900 words in ${name}.`,
    `Topic: "${topic.replace(/-/g, " ")}". Teach the reader something practical and accurate about investing, with concrete examples, at least two <h2> sections and one <ul>; avoid filler, hype and repetition.`,
    linkLine,
    `Add a short risk disclaimer. Do NOT guarantee returns or profits.`,
    `Return ONLY JSON: {"title": "...", "html": "..."} where html is body HTML (<p>, <h2>, <ul>). No markdown fences.`,
  ].join(" ");
}

function stripFences(s: string): string {
  return s
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function generatePost(
  lang: string,
  topic: string,
  withLink = true,
  fetchFn: typeof fetch = fetch,
): Promise<{ title: string; html: string }> {
  const init = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(lang, topic, withLink) }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  };
  // Retry transient capacity errors (503/429) with backoff; the flash models
  // get demand spikes. Kept short to stay within the function timeout.
  let res!: Awaited<ReturnType<typeof fetchFn>>;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetchFn(`${ENDPOINT}?key=${process.env.GEMINI_API_KEY ?? ""}`, init);
    if (res.ok || (res.status !== 503 && res.status !== 429)) break;
    if (attempt < 2) await new Promise((r) => setTimeout(r, 700 * 2 ** attempt));
  }
  if (!res.ok) {
    throw new Error(`gemini http ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("gemini: empty response");

  let parsed: { title?: string; html?: string };
  try {
    parsed = JSON.parse(stripFences(text));
  } catch {
    throw new Error("gemini: response is not valid JSON");
  }
  const { title, html } = parsed;
  if (!title || !html) throw new Error("gemini: missing title/html");

  // Auto-published with no human review, so enforce the link policy exactly:
  // a link post has ONE anchor to the correct domain+locale; a no-link post has
  // none (guards link loss, domain injection, and extra spam links).
  const hrefs = [...html.matchAll(/href="([^"]*)"/gi)].map((m) => m[1]);
  if (withLink) {
    if (hrefs.length !== 1 || !hrefs[0].startsWith(`${SITE}/${lang}`)) {
      throw new Error(`gemini: expected exactly one backlink to ${SITE}/${lang}`);
    }
  } else if (hrefs.length !== 0) {
    throw new Error("gemini: expected no links on this post");
  }
  return { title, html };
}
