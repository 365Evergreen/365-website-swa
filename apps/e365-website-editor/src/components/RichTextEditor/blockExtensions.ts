import { Node, mergeAttributes } from "@tiptap/core";
import { mediaUrl } from "../BlockDrawer/blocks";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
//import { Callout } from "../tiptap/Callout";
import { Video } from "../tiptap/VideoExtension";
//import { Vimeo } from "@fourwaves/tiptap-extension-vimeo";
import { Iframe } from "../tiptap/iFrameExtension/iFrameExtension";
//import { CodeBlock } from "./tiptap/CodeBlockExtension/CodeBlock";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Audio } from "../tiptap/AudioExtension";
import { YoutubeEmbed } from "../tiptap/YouTubeExtension/YouTubeExtension";
//import { Column } from "../tiptap/ColumnsExtension/Column";
//import { Columns } from "../tiptap/ColumnsExtension/Columns";
import { FileHandler } from "@tiptap/extension-file-handler";
//import { GlobalBlockModifiers } from "./tiptap/GlobalBlockModifiersExtension";
//import { Accordion } from "../tiptap/AccordionExtension/Accordion";
//import { AccordionContent } from "../tiptap/AccordionExtension/AccordionContent";
//import { AccordionHeader } from "../tiptap/AccordionExtension/AccordionHeader";
//const Callout = Node.create({
//  name: "callout",
//  group: "block",
//  content: "block+",
//  defining: true,
//  parseHTML: () => [{ tag: 'aside[data-type="callout"]' }],
//  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes(HTMLAttributes, { "data-type": "callout" }), 0],
//});

const Columns = Node.create({
  name: "columns",
  group: "block",
  content: "column{2,3}",
  isolating: true,
  parseHTML: () => [{ tag: 'div[data-type="columns"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "columns" }), 0],
});

const Column = Node.create({
  name: "column",
  content: "block+",
  isolating: true,
  parseHTML: () => [{ tag: 'div[data-type="column"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "column" }), 0],
});

const Accordion = Node.create({
  name: "accordion",
  group: "block",
  content: "accordionSummary accordionBody",
  defining: true,
  isolating: true,
  parseHTML: () => [{ tag: "details" }],
  renderHTML: ({ HTMLAttributes }) => ["details", mergeAttributes(HTMLAttributes, { open: true }), 0],
});

const AccordionSummary = Node.create({
  name: "accordionSummary",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "summary" }],
  renderHTML: ({ HTMLAttributes }) => ["summary", HTMLAttributes, 0],
});

const AccordionBody = Node.create({
  name: "accordionBody",
  content: "block+",
  defining: true,
  parseHTML: () => [{ tag: 'div[data-type="accordionBody"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "accordionBody" }), 0],
});

function mediaNode(name: "image" | "video" | "audio" | "embed") {
  const tag = name === "image" ? "img" : name === "embed" ? "iframe" : name;
  return Node.create({
    name,
    group: "block",
    atom: true,
    draggable: true,
    addAttributes: () => ({
      src: { default: null },
      title: { default: "" },
      ...(name === "image" ? { alt: { default: "" } } : {}),
      ...(name === "embed" ? {
        provider: {
          default: "embed",
          parseHTML: (element: HTMLElement) => element.getAttribute("data-provider") ?? "embed",
          renderHTML: (attributes: Record<string, unknown>) => ({ "data-provider": attributes.provider }),
        },
      } : {}),
    }),
    parseHTML: () => [{
      tag: `${tag}[src]`,
      getAttrs: (element: HTMLElement) => {
        try {
          mediaUrl(name, element.getAttribute("src") ?? "");
          return null;
        } catch {
          return false;
        }
      },
    }],
    renderHTML: ({ HTMLAttributes }) => {
      const src = mediaUrl(name, String(HTMLAttributes.src ?? ""));
      const isVideoProvider = ["https://www.youtube-nocookie.com", "https://player.vimeo.com"].includes(new URL(src).origin);
      return [tag, mergeAttributes(HTMLAttributes, {
        src,
        ...(name === "video" || name === "audio" ? { controls: true, preload: "metadata" } : {}),
        ...(name === "image" ? { loading: "lazy" } : {}),
        ...(name === "embed" ? {
          sandbox: isVideoProvider ? "allow-scripts allow-presentation allow-same-origin" : "allow-scripts allow-presentation",
          referrerpolicy: isVideoProvider ? "strict-origin-when-cross-origin" : "no-referrer",
          loading: "lazy",
          allowfullscreen: true,
        } : {}),
      })];
    },
  });
}

export const blockExtensions = [ Image, StarterKit, Video, Iframe, Link, Placeholder, Audio, YoutubeEmbed,
  Columns, Column, Accordion, AccordionSummary, AccordionBody,FileHandler,
  mediaNode("image"), mediaNode("video"), mediaNode("audio"), mediaNode("embed"),
];
