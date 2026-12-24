import type { Extensions } from "@tiptap/core";
import { Placeholder, Selection } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";
import { isSafeLink } from "@/lib/rich-text";

/** What people can write, the same as `src/lib/rich-text.ts` says. Pictures are added by `pictures.tsx`. */
export function getTextExtensions(placeholder: string): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      // Looks like a link.
      underline: false,
      dropcursor: { color: "var(--primary)", width: 2 },
      link: {
        openOnClick: false,
        defaultProtocol: "https",
        // While typing "company.com" there is no protocol yet; the editor adds it.
        isAllowedUri: (url, { defaultValidate }) => isSafeLink(url) || (!/^[a-z][a-z\d+.-]*:|^[/#?]/i.test(url) && defaultValidate(url)),
      },
    }),
    Placeholder.configure({ placeholder }),
    // Keeps the selected words visible while someone types the address of a link.
    Selection.configure({ className: "bg-primary/20" }),
  ];
}
