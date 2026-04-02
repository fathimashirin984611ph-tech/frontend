import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreate = vi.fn();

vi.mock("@anthropic-ai/sdk", () => {
  function AnthropicMock() {
    return { messages: { create: mockCreate } };
  }
  return { default: AnthropicMock };
});

const { POST } = await import("./route");

function makeRequest(body: unknown): Request {
  return new Request("http://localhost/api/convert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/convert", () => {
  beforeEach(() => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: "Converted text" }],
    });
  });

  it("returns 400 when text is missing", async () => {
    const res = await POST(makeRequest({ text: "", tones: ["professional"] }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });

  it("returns 400 when tones list is empty", async () => {
    const res = await POST(makeRequest({ text: "Hello world", tones: [] }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });

  it("returns 400 when all tones are invalid", async () => {
    const res = await POST(makeRequest({ text: "Hello world", tones: ["robot", "alien"] }));
    expect(res.status).toBe(400);
  });

  it("returns converted text for a single tone", async () => {
    const res = await POST(makeRequest({ text: "Hello world", tones: ["professional"] }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toHaveLength(1);
    expect(body.results[0].tone).toBe("professional");
    expect(body.results[0].text).toBe("Converted text");
  });

  it("returns results for all four tones in parallel", async () => {
    mockCreate
      .mockResolvedValueOnce({ content: [{ type: "text", text: "Professional version" }] })
      .mockResolvedValueOnce({ content: [{ type: "text", text: "Casual version" }] })
      .mockResolvedValueOnce({ content: [{ type: "text", text: "Social version" }] })
      .mockResolvedValueOnce({ content: [{ type: "text", text: "Polite version" }] });

    const res = await POST(
      makeRequest({ text: "Hello world", tones: ["professional", "casual", "social", "polite"] })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toHaveLength(4);
    const tones = body.results.map((r: { tone: string }) => r.tone);
    expect(tones).toContain("professional");
    expect(tones).toContain("casual");
    expect(tones).toContain("social");
    expect(tones).toContain("polite");
  });

  it("strips whitespace from input text", async () => {
    await POST(makeRequest({ text: "  Hello world  ", tones: ["casual"] }));
    const callArg = mockCreate.mock.calls[0][0];
    expect(callArg.messages[0].content).toContain("Hello world");
    expect(callArg.messages[0].content).not.toContain("  Hello world  ");
  });

  it("ignores unknown tones and processes valid ones", async () => {
    const res = await POST(
      makeRequest({ text: "Hello world", tones: ["professional", "unknown_tone"] })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toHaveLength(1);
    expect(body.results[0].tone).toBe("professional");
  });

  it("does not expose the API key in the response", async () => {
    const res = await POST(makeRequest({ text: "Hello", tones: ["polite"] }));
    const text = await res.text();
    expect(text).not.toContain("ANTHROPIC_API_KEY");
    expect(text).not.toContain("sk-ant");
  });
});
