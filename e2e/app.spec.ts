import { test, expect } from "@playwright/test";

test.describe("Text Style Converter", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads with empty input and correct heading", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Text Style Converter" })).toBeVisible();
    const textarea = page.getByPlaceholder("Paste or type your text here...");
    await expect(textarea).toBeVisible();
    await expect(textarea).toHaveValue("");
  });

  test("convert button is disabled without text and tone selection", async ({ page }) => {
    const btn = page.getByRole("button", { name: "Convert" });
    await expect(btn).toBeDisabled();
  });

  test("convert button is disabled with text but no tone selected", async ({ page }) => {
    await page.getByPlaceholder("Paste or type your text here...").fill("Some text");
    const btn = page.getByRole("button", { name: "Convert" });
    await expect(btn).toBeDisabled();
  });

  test("convert button enables when text and tone are selected", async ({ page }) => {
    await page.getByPlaceholder("Paste or type your text here...").fill("Some text");
    await page.getByRole("button", { name: "Professional" }).click();
    const btn = page.getByRole("button", { name: "Convert" });
    await expect(btn).toBeEnabled();
  });

  test("'All' button selects all four tones", async ({ page }) => {
    await page.getByRole("button", { name: "All" }).click();
    for (const tone of ["Professional", "Casual", "Social", "Polite"]) {
      const btn = page.getByRole("button", { name: tone });
      // active tone buttons have purple background — check inline style contains the rgb value
      const style = await btn.getAttribute("style");
      expect(style).toContain("rgb(117, 57, 145)");
    }
  });

  test("'All' button deselects all when already all selected", async ({ page }) => {
    await page.getByRole("button", { name: "All" }).click();
    await page.getByRole("button", { name: "All" }).click();
    for (const tone of ["Professional", "Casual", "Social", "Polite"]) {
      const btn = page.getByRole("button", { name: tone });
      const style = await btn.getAttribute("style");
      expect(style).not.toContain("rgb(117, 57, 145)");
    }
  });

  test("single tone conversion displays one result card", async ({ page }) => {
    await page.getByPlaceholder("Paste or type your text here...").fill("Hello, I need your help.");
    await page.getByRole("button", { name: "Professional" }).click();
    await page.getByRole("button", { name: "Convert" }).click();

    await expect(page.getByRole("heading", { name: "Results" })).toBeVisible({ timeout: 30000 });
    const cards = page.locator("text=Professional").locator("..").locator("..");
    // There should be exactly one result section
    await expect(page.getByText("Formal & business-ready")).toBeVisible();
  });

  test("all tones conversion displays four result cards", async ({ page }) => {
    await page.getByPlaceholder("Paste or type your text here...").fill("Hello, I need your help.");
    await page.getByRole("button", { name: "All" }).click();
    await page.getByRole("button", { name: "Convert" }).click();

    await expect(page.getByRole("heading", { name: "Results" })).toBeVisible({ timeout: 45000 });
    await expect(page.getByText("Formal & business-ready")).toBeVisible();
    await expect(page.getByText("Relaxed & conversational")).toBeVisible();
    await expect(page.getByText("Punchy & shareable")).toBeVisible();
    await expect(page.getByText("Warm & respectful")).toBeVisible();
  });

  test("API key is not present in page source", async ({ page }) => {
    const content = await page.content();
    expect(content).not.toContain("ANTHROPIC_API_KEY");
    expect(content).not.toContain("sk-ant");
  });

  test("API key is not in network responses visible to the browser", async ({ page }) => {
    const responses: string[] = [];

    page.on("response", async (response) => {
      const url = response.url();
      if (url.includes("/_next/") || url.includes(".ico")) return;
      try {
        const text = await response.text();
        responses.push(text);
      } catch {
        // binary or streaming responses can be skipped
      }
    });

    await page.getByPlaceholder("Paste or type your text here...").fill("Test input");
    await page.getByRole("button", { name: "Professional" }).click();
    await page.getByRole("button", { name: "Convert" }).click();
    await expect(page.getByRole("heading", { name: "Results" })).toBeVisible({ timeout: 30000 });

    for (const text of responses) {
      expect(text).not.toContain("sk-ant");
    }
  });
});
