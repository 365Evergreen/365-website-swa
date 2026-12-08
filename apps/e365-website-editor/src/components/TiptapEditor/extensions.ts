import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
import { Callout } from "../tiptap/CalloutExtension/Callout";
import { Video } from "../tiptap/VideoExtension";
//import { Vimeo } from "@fourwaves/tiptap-extension-vimeo";
import { Iframe } from "../tiptap/iFrameExtension/iFrameExtension";
import { CodeBlock } from "../tiptap/CodeBlockExtension/CodeBlock";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Audio } from "../tiptap/AudioExtension";
import { YoutubeEmbed } from "../tiptap/YouTubeExtension/YouTubeExtension";
import { Column } from "../tiptap/ColumnsExtension/Column";
import { Columns } from "../tiptap/ColumnsExtension/Columns";
//import { GlobalBlockModifiers } from "./tiptap/GlobalBlockModifiersExtension";
import { Accordion } from "../tiptap/AccordionExtension/Accordion";
import { AccordionContent } from "../tiptap/AccordionExtension/AccordionContent";
import { AccordionHeader } from "../tiptap/AccordionExtension/AccordionHeader";
/** Extensions needed to render stored content (shared by editor and public view). */
export const contentExtensions = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
    link: false,
    dropcursor: false,
    codeBlock: false,
  }),

  Iframe.configure({
    HTMLAttributes: { class: "custom-iframe-class" },
  }),
  Image,
  CodeBlock,
 
  Video,
  Link.configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    HTMLAttributes: {
      rel: "noopener noreferrer",
      target: "_blank",
    },
  }),

  Placeholder.configure({
    placeholder: "Start writing your post…",
  }),
  Audio,
  YoutubeEmbed,
Callout.configure({
  HTMLAttributes: { class: "custom-callout-class" },
  variant: "info",
}),
  Column,
  Columns,
  //GlobalBlockModifiers,
  Accordion.configure({
    HTMLAttributes: { class: "custom-accordion-class" },
  }),
  AccordionContent.configure({
    HTMLAttributes: { class: "custom-accordion-content-class" },
  }),
  AccordionHeader.configure({
    HTMLAttributes: { class: "custom-accordion-header-class" },
  }),
  AccordionHeader.extend({ name: "accordionSummary" }),
  AccordionContent.extend({ name: "accordionBody" }),

];
