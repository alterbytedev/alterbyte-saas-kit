import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/forms";

const schema = z.object({
  name: z.string().min(1, "Enter a name"),
  email: z.email("Enter an email"),
  token: z.string().min(1, "The link has expired").optional(),
});
const action = vi.fn<(form: FormData) => Promise<ActionResult>>();
const onSuccess = vi.fn();

let root: Root;
let container: HTMLElement;

const field = (name: string) => container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
const messages = () => [...container.querySelectorAll("[role=alert]")].map((el) => el.textContent);
function type(name: string, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field(name), value);
    field(name).dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const submit = () => act(async () => container.querySelector("form")!.requestSubmit());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", vi.fn(async () => new Response()));
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  action.mockReset().mockResolvedValue({ success: true });
  onSuccess.mockReset();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() =>
    root.render(
      <Form schema={schema} action={action} onSuccess={onSuccess}>
        <FormField name="name" label="Name" hint="As on the invoice">
          <Input />
        </FormField>
        <FormField name="email" label="Email">
          <Input />
        </FormField>
      </Form>
    )
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("Form", () => {
  it("shows each error at its field, goes to the first one and does not call the server", async () => {
    await submit();
    expect(messages()).toEqual(["Enter a name", "Enter an email"]);
    expect(action).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field("name"));
    expect(field("name").getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(field("name").getAttribute("aria-describedby")!)?.textContent).toBe("Enter a name");
  });

  it("takes an error away once the field is right, and shows the hint again", async () => {
    await submit();
    expect(container.textContent).not.toContain("As on the invoice");
    type("name", "Ana");
    expect(messages()).toEqual(["Enter an email"]);
    expect(container.textContent).toContain("As on the invoice");
  });

  it("shows errors of the server at the field and keeps what was typed", async () => {
    action.mockResolvedValue({ error: "Taken", fieldErrors: { email: "Taken" } });
    type("name", "Ana");
    type("email", "ana@example.com");
    await submit();
    expect(messages()).toEqual(["Taken"]);
    expect(field("email").value).toBe("ana@example.com");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows an error above the form when its field is not on the screen", async () => {
    action.mockResolvedValue({ error: "The link has expired", fieldErrors: { token: "The link has expired" } });
    type("name", "Ana");
    type("email", "ana@example.com");
    await submit();
    expect(messages()).toEqual(["The link has expired"]);
  });

  it("hands over the checked data and empties the form after success", async () => {
    type("name", "Ana");
    type("email", "ana@example.com");
    await submit();
    expect(onSuccess).toHaveBeenCalledWith({ name: "Ana", email: "ana@example.com" });
    expect(field("name").value).toBe("");
  });

  it("gives an error code when the server fails, and keeps the input", async () => {
    action.mockRejectedValue(Object.assign(new Error("boom"), { digest: "12345" }));
    type("name", "Ana");
    type("email", "ana@example.com");
    await submit();
    expect(messages()[0]).toContain("Error code: 12345");
    expect(field("name").value).toBe("Ana");
  });
});
