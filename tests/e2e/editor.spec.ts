/** Writes as people do: with the keyboard, the buttons and the clipboard. The samples hold both editors. */
import { expect, test, type Page } from "@playwright/test";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-editor-${Date.now()}@example.com`;
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Puts it on the clipboard of the page and pastes it, as Ctrl+V does with a copy from another program. */
async function paste(page: Page, data: { html?: string; text?: string; picture?: string }) {
  await page.evaluate(({ html, text, picture }) => {
    const clipboardData = new DataTransfer();
    if (html) clipboardData.setData("text/html", html);
    if (text) clipboardData.setData("text/plain", text);
    if (picture) {
      const bytes = Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0));
      clipboardData.items.add(new File([bytes], "image.png", { type: "image/png" }));
    }
    document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, data);
}

test.afterAll(() => deleteUser(EMAIL));

test("write, format, paste and save", async ({ page }) => {
  test.setTimeout(5 * 60_000);
  await inviteToNewTenant(EMAIL, "E2E Editor");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await test.step("a field in a form", async () => {
    await page.goto("/dashboard/samples/writing");
    const field = page.getByRole("textbox", { name: "Description" });
    await field.waitFor();
    await page.getByRole("button", { name: "Save description" }).click();
    await expect(page.getByText("Write a description")).toBeVisible();
    await expect(field).toBeFocused();

    await page.keyboard.type("Bring:");
    await expect(page.getByText("Write a description")).toBeHidden();
    await page.keyboard.press("Enter");
    await page.keyboard.type("- shoes");
    await page.keyboard.press("Enter");
    await page.keyboard.type("badge");
    await paste(page, { html: '<p>s<img src="https://pictures.test/a.png"></p>' });
    await expect(page.getByText("pasted without its pictures")).toBeVisible();
    await page.getByRole("button", { name: "Save description" }).click();
    const read = page.getByText("What people read").locator("..");
    await expect(read.getByRole("listitem")).toHaveText(["shoes", "badges"]);
    await expect(field).toHaveText("");

    await page.getByLabel("Short").fill("Twelve chars");
    await expect(page.getByText("12 / 60")).toBeVisible();
  });

  // No other website is needed for this test.
  await page.route("**/api/samples/picture", (route) =>
    route.request().postData()?.includes("broken")
      ? route.fulfill({ status: 422, json: { error: "This website does not give the picture" } })
      : route.fulfill({ contentType: "image/png", body: Buffer.from(PNG, "base64") })
  );
  await page.goto("/dashboard/samples/article");
  const text = page.getByRole("textbox", { name: "Text", exact: true });
  await text.waitFor();

  await test.step("a title, and words formatted with the keyboard only", async () => {
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("");
    await page.keyboard.type("My article");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Subtitle" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(text).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    await page.keyboard.type("## Start");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Some words");
    await expect(text.locator("h2")).toHaveText("Start");

    await page.keyboard.press("Shift+Home");
    await expect(page.getByRole("toolbar", { name: "Formatting" })).toBeVisible();
    await page.keyboard.press("Alt+F10");
    await expect(page.getByRole("button", { name: "Bold" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(text.locator("strong")).toHaveText("Some words");
    await expect(text).toBeFocused();

    await page.keyboard.press("ControlOrMeta+k");
    await page.getByLabel("Address of the link").fill("javascript:alert(1)");
    await page.keyboard.press("Enter");
    await expect(text.locator("a")).toHaveCount(0);
    await page.getByLabel("Address of the link").fill("company.com");
    await page.keyboard.press("Enter");
    await expect(text.locator("a")).toHaveAttribute("href", "https://company.com");
    await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  });

  await test.step("the + on an empty line", async () => {
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Alt+F10");
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Divider" }).click();
    await expect(text.locator("hr")).toHaveCount(1);
    await expect(text).toBeFocused();
  });

  await test.step("text with pictures from a website", async () => {
    await paste(page, {
      html: '<h1>News</h1><p>One<img src="https://pictures.test/1.png" alt="First"></p><p>Two</p><img src="https://pictures.test/broken.png"><p>Three</p><img src="https://pictures.test/3.png">',
      text: "News",
    });
    await expect(text).toContainText("Three");
    await expect(text.locator("img")).toHaveCount(2);
    await expect(text.getByText("This website does not give the picture")).toBeVisible();
    await expect(page.getByText("1 picture is not saved yet")).toBeVisible();

    // The file window opens for real, so the button is more than a picture of one.
    const chooser = page.waitForEvent("filechooser");
    await text.getByText("Choose a file").click();
    await (await chooser).setFiles({ name: "mine.png", mimeType: "image/png", buffer: Buffer.from(PNG, "base64") });
    // The first upload also waits until the development server has built the route.
    await expect(text.locator("img")).toHaveCount(3, { timeout: 60_000 });
    await expect(page.getByText("not saved yet")).toBeHidden();
  });

  await test.step("a screenshot, and text from Notepad", async () => {
    await text.locator("p", { hasText: "Three" }).click();
    await paste(page, { picture: PNG });
    await expect(text.locator("img")).toHaveCount(4);
    await text.locator("p", { hasText: "Three" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await paste(page, { text: "Line one\r\nline two\r\n\r\n- first\r\n- second" });
    await expect(text.getByRole("listitem")).toHaveText(["first", "second"]);
    await expect(text.locator("p", { hasText: "Line one" }).locator("br")).toHaveCount(1);
  });

  await test.step("the reader sees the same", async () => {
    await page.getByText("Preview").click();
    const article = page.getByRole("article");
    await expect(article.locator("img")).toHaveCount(4);
    await expect(article.locator("h2")).toHaveText(["My article", "Start", "News"]);
    await expect(article.getByRole("img", { name: "First" })).toHaveCount(1);
    await expect(article.getByRole("listitem")).toHaveText(["first", "second"]);
  });
});
