import type { Extensions } from "@tiptap/core";
import Link from "@tiptap/extension-link";
import StarterKit from "@tiptap/starter-kit";
import { GlobalBlockAttributes } from "../schema/globalAttributes";
import { Accordion, AccordionBody, AccordionContent, AccordionHeader, AccordionSummary } from "../schema/nodes/accordion";
import { Callout } from "../schema/nodes/callout";
import { CodeBlock } from "../schema/nodes/codeBlock";
import { Column, Columns } from "../schema/nodes/columns";
import { Audio, Iframe, Image, Video, Vimeo, YoutubeEmbed } from "../schema/nodes/media";

/**
 * The canonical schema: every node and mark that stored content may contain.
 *
 * Both the editor and the public renderer build their schema from this list,
 * so a block saved in one always round-trips in the other.
 */
export function createSchemaExtensions(): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: false,
      dropcursor: false,
      codeBlock: false,
    }),

    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      HTMLAttributes: {
        rel: "noopener noreferrer",
        target: "_blank",
      },
    }),

    // Text and structural blocks.
    CodeBlock,
    Callout,
    Columns,
    Column,
    Accordion,
    AccordionContent,
    AccordionHeader,
    // Aliases kept so drafts saved under the earlier names still parse.
    AccordionSummary,
    AccordionBody,

    // Media and embeds.
    Image,
    Video,
    Audio,
    YoutubeEmbed,
    Vimeo,
    Iframe,

    // Alignment, width and colour attributes shared by block nodes.
    GlobalBlockAttributes,
  ];
}

export default createSchemaExtensions;
