import { mediaUrl } from "../../BlockDrawer/blocks";
import { createMediaNode } from "../mediaNode";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    youtube: { setYoutubeVideo: (url: string) => ReturnType };
  }
}

export const YoutubeEmbed = createMediaNode("youtube").extend({
  addCommands() {
    return {
      setYoutubeVideo: (url) => ({ commands }) => commands.insertContent({
        type: this.name, attrs: { src: mediaUrl("youtube", url) },
      }),
    };
  },
});
