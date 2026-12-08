import { createMediaNode } from "./mediaNode";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    audio: { setAudio: (src: string) => ReturnType };
  }
}

export const Audio = createMediaNode("audio").extend({
  addCommands() {
    return { setAudio: (src) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { src } }) };
  },
});
