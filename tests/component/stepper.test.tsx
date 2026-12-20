import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Stepper } from "@/components/ui/stepper";

const steps = [{ label: "Upload" }, { label: "Check" }, { label: "Import" }];

function render(props: Omit<React.ComponentProps<typeof Stepper>, "steps">) {
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(<Stepper steps={steps} {...props} />);
  const items = [...el.querySelectorAll("li")];
  return {
    states: items.map((item) => item.querySelector(".sr-only")?.textContent),
    current: items.findIndex((item) => item.getAttribute("aria-current") === "step"),
    fills: [...el.querySelectorAll<HTMLElement>("[style]")].map((line) => line.style.width),
  };
}

describe("Stepper", () => {
  it("fills the line up to the progress of the current step", () => {
    expect(render({ current: 1, progress: 40 })).toEqual({
      states: ["Completed:", "Current:", "Not started:"],
      current: 1,
      fills: ["100%", "40%"],
    });
  });

  it("tells a failed step and a running step apart", () => {
    expect(render({ current: 2, status: "error" }).states[2]).toBe("Failed:");
    expect(render({ current: 0, status: "loading" }).states[0]).toBe("In progress:");
  });

  it("has no current step when everything is done", () => {
    const result = render({ current: 3 });
    expect(result.states).toEqual(["Completed:", "Completed:", "Completed:"]);
    expect(result.current).toBe(-1);
  });
});
