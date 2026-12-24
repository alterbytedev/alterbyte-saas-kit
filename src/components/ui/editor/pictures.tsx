"use client";

import { useEffect, useSyncExternalStore } from "react";
import { mergeAttributes, Node } from "@tiptap/core";
import { Image as ImageNode } from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "../button";
import { Progress } from "../progress";
import { PENDING_PICTURE } from "./content";
import type { PictureLoader } from "./picture-loader";

export const PICTURE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif";

/** A picture with the field for its description, which goes with it as `alt`. */
function Picture({ node, selected, updateAttributes, editor }: NodeViewProps) {
  const { src, alt } = node.attrs as { src: string; alt: string | null };
  return (
    <NodeViewWrapper as="figure">
      <Image
        src={src}
        alt={alt ?? ""}
        width={0}
        height={0}
        unoptimized
        data-drag-handle
        className={cn("h-auto w-auto", selected && "ring-2 ring-ring ring-offset-2 ring-offset-background")}
      />
      {editor.isEditable && (
        <input
          aria-label="Description of the picture"
          placeholder="Describe this picture for people who cannot see it"
          defaultValue={alt ?? ""}
          maxLength={500}
          onChange={(event) => updateAttributes({ alt: event.target.value })}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            editor.commands.focus();
          }}
          className="mt-1 w-full rounded-sm bg-transparent py-1 text-sm text-muted-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      )}
    </NodeViewWrapper>
  );
}

/** Holds the place of a picture that is on its way, or that did not come in. */
function PendingPicture({ node, selected, editor, getPos, deleteNode, extension }: NodeViewProps) {
  const { loader } = extension.options as { loader: PictureLoader };
  const { id, alt } = node.attrs as { id: string; alt: string };
  const state = useSyncExternalStore(loader.subscribe, () => loader.getState(id), () => loader.getState(id));
  const src = state.status === "done" ? state.src : undefined;

  useEffect(() => {
    const position = getPos();
    if (!src || position === undefined || editor.isDestroyed) return;
    const picture = editor.schema.nodes.image.create({ src, alt });
    // Not a step of its own: undo takes the paste away, not only the last picture that came in.
    editor.view.dispatch(editor.state.tr.replaceWith(position, position + node.nodeSize, picture).setMeta("addToHistory", false));
  }, [src, alt, editor, getPos, node.nodeSize]);

  return (
    <NodeViewWrapper className={cn("rounded-lg border border-dashed border-input p-4 text-sm", selected && "ring-2 ring-ring")} contentEditable={false}>
      {state.status === "failed" ? (
        <div className="space-y-3">
          <p role="alert">
            <span className="font-medium">This picture is missing.</span> {state.reason.replace(/\.$/, "")}.
            {alt && <span className="block text-muted-foreground">It shows: {alt}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            {state.canRetry && <Button variant="outline" size="sm" onClick={() => loader.retry(id)}>Try again</Button>}
            {loader.handlers.onImageUpload && (
              // A click on a label opens the file window, without a hidden button.
              <Button variant="outline" size="sm" nativeButton={false} render={<label />} className="cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-ring/30">
                Choose a file
                <input
                  type="file"
                  accept={PICTURE_ACCEPT}
                  className="sr-only"
                  onChange={({ target }) => target.files?.[0] && loader.retry(id, target.files[0])}
                />
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={deleteNode}>Remove</Button>
          </div>
        </div>
      ) : (
        <Progress label="Getting the picture" value={state.status === "loading" ? state.percent : 100} valueText="" />
      )}
    </NodeViewWrapper>
  );
}

export function getPictureExtensions(loader: PictureLoader) {
  return [
    ImageNode.extend({
      addNodeView: () => ReactNodeViewRenderer(Picture),
      // The address only: pasted text went through `cleanPastedHtml`, which leaves no other pictures.
      parseHTML: () => [],
    }),
    Node.create<{ loader: PictureLoader }>({
      name: PENDING_PICTURE,
      group: "block",
      atom: true,
      draggable: true,
      addOptions: () => ({ loader }),
      addAttributes: () => ({
        id: { default: "", parseHTML: (element) => element.dataset.pendingPicture, renderHTML: ({ id }) => ({ "data-pending-picture": id }) },
        alt: { default: "", parseHTML: (element) => element.dataset.alt ?? "", renderHTML: ({ alt }) => ({ "data-alt": alt }) },
      }),
      parseHTML: () => [{ tag: "div[data-pending-picture]" }],
      renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes)],
      addNodeView: () => ReactNodeViewRenderer(PendingPicture),
    }),
  ];
}
