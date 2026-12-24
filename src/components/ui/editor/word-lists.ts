/**
 * Word does not copy its lists as lists: every line is a paragraph with its level
 * in the style, and the bullet or number as text in front. Makes real lists of them.
 */
export function restoreWordLists(body: HTMLElement) {
  /** The open lists, from the outer one in. */
  let open: HTMLElement[] = [];
  let last: Element | null = null;

  for (const line of body.querySelectorAll<HTMLElement>("p[style*='mso-list'], h1[style*='mso-list'], h2[style*='mso-list'], h3[style*='mso-list']")) {
    const level = Number(/mso-list:[^;"]*level(\d+)/i.exec(line.getAttribute("style") ?? "")?.[1]);
    if (!level) continue;
    const marker = line.querySelector<HTMLElement>("[style*='mso-list:Ignore' i], [style*='mso-list: Ignore' i]");
    // "1." and "a)" count. A bullet is a sign, or the letter "o" of a symbol font.
    const kind = /^\s*(\d+|[a-z]{1,4})[.)]/i.test(marker?.textContent ?? "") ? "ol" : "ul";
    marker?.remove();
    // A numbered heading is a heading.
    if (line.tagName !== "P") continue;

    if (line.previousElementSibling !== last || last === null) open = [];
    open = open.slice(0, level);
    if (open.length === level && open[level - 1].tagName.toLowerCase() !== kind) open = open.slice(0, level - 1);

    if (open.length === 0) {
      const list = document.createElement(kind);
      line.before(list);
      open.push(list);
    }
    // One step deeper at most, however far Word moved it.
    else if (open.length < level) {
      const list = document.createElement(kind);
      open[open.length - 1].lastElementChild?.append(list);
      open.push(list);
    }
    const item = document.createElement("li");
    const paragraph = document.createElement("p");
    paragraph.append(...line.childNodes);
    item.append(paragraph);
    open[open.length - 1].append(item);
    last = open[0];
    line.remove();
  }
}
