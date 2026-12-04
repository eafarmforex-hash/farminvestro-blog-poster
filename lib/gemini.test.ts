import { test, expect } from "vitest";
import { generatePost } from "./gemini.js";

function resp(text: string) {
  return async () =>
    ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text }] } }],
      }),
    }) as unknown as Response;
}

const gen = (lang: string, text: string, withLink = true) =>
  generatePost(lang, "t", withLink, resp(text) as unknown as typeof fetch);

test("parses title+html with valid backlink", async () => {
  const html = `<p>x</p><p><a href="https://www.eafarmforex.com/en">Farm Investro</a></p>`;
  const r = await gen("en", JSON.stringify({ title: "T", html }));
  expect(r.title).toBe("T");
  expect(r.html).toContain("eafarmforex.com/en");
});

test("strips ```json fences", async () => {
  const html = `<a href="https://www.eafarmforex.com/vi">f</a>`;
  const text = "```json\n" + JSON.stringify({ title: "T", html }) + "\n```";
  const r = await gen("vi", text);
  expect(r.title).toBe("T");
});

test("rejects when backlink missing", async () => {
  await expect(gen("en", JSON.stringify({ title: "T", html: "<p>no link</p>" }))).rejects.toThrow();
});

test("rejects wrong/injected domain", async () => {
  const bad = `<a href="https://evil.com/en">x</a>`;
  await expect(gen("en", JSON.stringify({ title: "T", html: bad }))).rejects.toThrow();
});

test("rejects extra link alongside valid backlink", async () => {
  const html = `<a href="https://www.eafarmforex.com/en">ok</a> <a href="https://spam.example/x">click</a>`;
  await expect(gen("en", JSON.stringify({ title: "T", html }))).rejects.toThrow();
});

test("rejects lookalike suffix domain", async () => {
  const html = `<a href="https://www.eafarmforex.com.evil.com/en">x</a>`;
  await expect(gen("en", JSON.stringify({ title: "T", html }))).rejects.toThrow();
});

test("no-link post accepts html with no anchors", async () => {
  const html = `<h2>Topic</h2><p>Plain informational content, no links.</p>`;
  const r = await gen("en", JSON.stringify({ title: "T", html }), false);
  expect(r.title).toBe("T");
});

test("no-link post rejects any anchor", async () => {
  const html = `<p><a href="https://www.eafarmforex.com/en">x</a></p>`;
  await expect(gen("en", JSON.stringify({ title: "T", html }), false)).rejects.toThrow();
});
