import { createMediaNode } from "./mediaNode";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: { setVideo: (src: string) => ReturnType };
  }
}

export const Video = createMediaNode("video").extend({
  addCommands() {
    return { setVideo: (src) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { src } }) };
  },
});
