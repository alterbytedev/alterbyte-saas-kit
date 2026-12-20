import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

function render(element: React.ReactElement) {
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(element);
  return el.querySelector("button")!;
}

describe("Button", () => {
  it("cannot be pressed while loading, and says it is busy", () => {
    const button = render(<Button loading>Save</Button>);
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("[data-slot=spinner]")).not.toBeNull();
    expect(button.textContent).toBe("Save");
  });

  it("stays disabled for another reason when it is not loading", () => {
    expect(render(<Button disabled>Save</Button>).disabled).toBe(true);
    expect(render(<Button>Save</Button>).disabled).toBe(false);
  });
});
