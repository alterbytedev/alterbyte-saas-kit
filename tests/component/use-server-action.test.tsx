import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it, vi } from "vitest";

const { toast } = vi.hoisted(() => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("sonner", () => ({ toast }));

import { useServerAction } from "@/hooks/use-server-action";
import type { ActionResult } from "@/lib/forms";

const action = vi.fn<() => Promise<ActionResult>>();

function Save() {
  const { run, pending } = useServerAction();
  return <button disabled={pending} onClick={() => run(action, "Saved")}>Save</button>;
}

async function press() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  await act(async () => createRoot(container).render(<Save />));
  await act(async () => container.querySelector("button")!.click());
  return container.querySelector("button");
}

beforeEach(() => vi.clearAllMocks());

it("says that it worked, or shows the error of the action", async () => {
  action.mockResolvedValueOnce({ success: true });
  await press();
  expect(toast.success).toHaveBeenCalledWith("Saved");
  action.mockResolvedValueOnce({ error: "Not allowed" });
  await press();
  expect(toast.error).toHaveBeenCalledWith("Not allowed");
});

it("keeps the page when the connection is lost", async () => {
  action.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const button = await press();
  expect(button?.disabled).toBe(false);
  expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("No connection"));
});
