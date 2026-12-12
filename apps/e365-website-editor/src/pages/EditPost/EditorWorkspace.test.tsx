// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostContent } from "../../types/content";
import { EditorWorkspace } from "./EditorWorkspace";

const initialPost: PostContent = {
  postId: "00001", title: "Keyboard fixture", slug: "keyboard-fixture", category: null, featuredImage: null,
  Blocks: [{ type: "paragraph", content: [{ type: "text", text: "Article text" }] }],
};

function element<T extends Element = HTMLElement>(selector: string): T {
  const result = document.querySelector<T>(selector);
  if (!result) throw new Error(`Missing test element: ${selector}`);
  return result;
}

describe("editor keyboard and toolbar focus", () => {
  let root: Root;
  const onSave = vi.fn();

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", vi.fn(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const createRange = document.createRange.bind(document);
    vi.spyOn(document, "createRange").mockImplementation(() => {
      const range = createRange();
      range.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: () => [][Symbol.iterator]() });
      range.getBoundingClientRect = () => new DOMRect();
      return range;
    });
    onSave.mockClear();
    const container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    function Harness() {
      const [post, setPost] = useState(initialPost);
      return <MemoryRouter><EditorWorkspace source="posts" post={post} saving={false} uploading={false} dirty={false}
        canSave error={null} message={null} onSave={onSave} onUpload={async (file) => file.name}
        onChange={(changes) => setPost((current) => ({ ...current, ...changes }))} /></MemoryRouter>;
    }
    await act(async () => { root.render(<Harness />); });
  });

  afterEach(async () => {
    await act(async () => { root.unmount(); });
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("only exposes formatting while the canvas or its toolbar has focus", async () => {
    const toolbar = element('[aria-label="Block formatting"]');
    expect(toolbar.getAttribute("aria-hidden")).toBe("true");
    await act(async () => { element('[aria-label="Article body"]').focus(); });
    expect(toolbar.getAttribute("aria-hidden")).toBe("false");
    await act(async () => { element('[aria-label="Block type"]').focus(); });
    expect(toolbar.getAttribute("aria-hidden")).toBe("false");
    await act(async () => { element("textarea").focus(); });
    expect(toolbar.getAttribute("aria-hidden")).toBe("true");
    expect(toolbar.hasAttribute("inert")).toBe(true);
  });

  it("changes block type without stealing keyboard focus from the dropdown", async () => {
    await act(async () => { element('[aria-label="Article body"]').focus(); });
    const select = element<HTMLSelectElement>('[aria-label="Block type"]');
    await act(async () => {
      select.focus();
      select.value = "heading2";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    });
    expect(element('[aria-label="Article body"] h2').textContent).toBe("Article text");
    expect(document.activeElement).toBe(select);
    expect(element('[aria-label="Block formatting"]').getAttribute("aria-hidden")).toBe("false");
  });

  it("keeps pointer formatting from blurring the canvas", async () => {
    const body = element('[aria-label="Article body"]');
    await act(async () => { body.focus(); });
    const pointerDown = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
    element<SVGSVGElement>('[aria-label="Bold"] svg').dispatchEvent(pointerDown);
    expect(pointerDown.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(body);
  });

  it("focuses a newly inserted block immediately so the first keystrokes are not lost", async () => {
    const body = element('[aria-label="Article body"]');
    await act(async () => { body.focus(); });
    const paragraph = [...document.querySelectorAll("button")].find((button) => button.textContent === "Paragraph");
    if (!paragraph) throw new Error("Missing paragraph block.");
    await act(async () => {
      paragraph.focus();
      paragraph.click();
      expect(document.activeElement).toBe(body);
    });
    expect(body.querySelectorAll("p")).toHaveLength(2);
  });

  it("sets a code block language without stealing focus or changing its text", async () => {
    await act(async () => { element('[aria-label="Article body"]').focus(); });
    await act(async () => {
      const blockType = element<HTMLSelectElement>('[aria-label="Block type"]');
      blockType.value = "codeBlock";
      blockType.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const language = element<HTMLSelectElement>('[aria-label="Code language"]');
    await act(async () => {
      language.focus();
      language.value = "powershell";
      language.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(document.activeElement).toBe(language);
    expect(element('[aria-label="Article body"] pre').getAttribute("data-language")).toBe("powershell");
    expect(element('[aria-label="Article body"] code').textContent).toBe("Article text");
    expect(element('[aria-label="Article body"] code').classList.contains("language-powershell")).toBe(true);
  });

  it("saves once for Ctrl/Cmd+S without intercepting composition or modified shortcuts", () => {
    const shortcut = (options: KeyboardEventInit) => {
      const event = new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true, ...options });
      window.dispatchEvent(event);
      return event;
    };
    expect(shortcut({ ctrlKey: true }).defaultPrevented).toBe(true);
    expect(shortcut({ metaKey: true }).defaultPrevented).toBe(true);
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(shortcut({ ctrlKey: true, repeat: true }).defaultPrevented).toBe(true);
    expect(shortcut({ ctrlKey: true, isComposing: true }).defaultPrevented).toBe(false);
    expect(shortcut({ ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    expect(shortcut({ ctrlKey: true, altKey: true }).defaultPrevented).toBe(false);
    expect(onSave).toHaveBeenCalledTimes(2);
  });
});
