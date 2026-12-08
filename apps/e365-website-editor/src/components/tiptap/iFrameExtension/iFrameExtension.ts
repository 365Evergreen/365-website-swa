import { mediaUrl } from "../../BlockDrawer/blocks";
import { createMediaNode } from "../mediaNode";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    iframe: { setIframe: (options: { src: string }) => ReturnType };
  }
}

export const Iframe = createMediaNode("iframe").extend({
  addCommands() {
    return {
      setIframe: ({ src }) => ({ commands }) => commands.insertContent({
        type: this.name, attrs: { src: mediaUrl("embed", src) },
      }),
    };
  },
});
