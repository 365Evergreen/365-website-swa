// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BlockDrawer } from "./BlockDrawer";

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing element: ${selector}`);
  return found;
}

describe("media block source options", () => {
  let root: Root;
  const onInsert = vi.fn(() => true);
  const onUpload = vi.fn(async () => true);

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    onInsert.mockClear();
    onUpload.mockReset().mockResolvedValue(true);
    const container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => {
      root.render(<BlockDrawer id="blocks" open onClose={() => {}} onInsert={onInsert} onUpload={onUpload} />);
    });
  });

  afterEach(async () => {
    await act(async () => { root.unmount(); });
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function choose(label: string, upload = true) {
    const button = [...document.querySelectorAll("button")].find((item) => item.textContent === label);
    if (!button) throw new Error(`Missing ${label} block.`);
    await act(async () => { button.click(); });
    if (upload) await act(async () => {
      const source = element<HTMLSelectElement>("select");
      source.value = "upload";
      source.dispatchEvent(new Event("change", { bubbles: true }));
    });
    element<HTMLInputElement>('[name="description"]').value = "Accessible media";
  }

  async function submit(file?: File) {
    const NativeFormData = window.FormData;
    vi.spyOn(window, "FormData").mockImplementation(function(form) {
      const data = new NativeFormData(form);
      if (file) data.set("file", file);
      return data;
    });
    await act(async () => {
      element("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
  }

  it.each(["image", "video", "audio"])("uploads a local %s file with its accessible description", async (type) => {
    await choose(type[0]!.toUpperCase() + type.slice(1));
    expect(element("input[type=file]").getAttribute("accept")).toBe(`${type}/*`);
    const file = new File(["media"], "fixture", { type: `${type}/webm` });
    await submit(file);
    expect(onUpload).toHaveBeenCalledWith(type, file, "Accessible media");
    expect(onInsert).not.toHaveBeenCalled();
    expect(document.querySelector("form")).toBeNull();
  });

  it("keeps the existing HTTPS URL option for media", async () => {
    await choose("Image", false);
    element<HTMLInputElement>('[name="url"]').value = "https://example.com/image.webp";
    await submit();
    expect(onUpload).not.toHaveBeenCalled();
    expect(onInsert).toHaveBeenCalledWith(expect.objectContaining({
      type: "image", attrs: expect.objectContaining({ src: "https://example.com/image.webp", alt: "Accessible media" }),
    }));
  });

  it("rejects mismatched files before uploading", async () => {
    await choose("Video");
    await submit(new File(["image"], "image.png", { type: "image/png" }));
    expect(onUpload).not.toHaveBeenCalled();
    expect(element('[role="alert"]').textContent).toBe("Choose a valid video file.");
  });

  it("reports storage failures and keeps the form available for retry", async () => {
    onUpload.mockRejectedValueOnce(new Error("Upload denied."));
    await choose("Audio");
    await submit(new File(["audio"], "audio.mp3", { type: "audio/mpeg" }));
    expect(element('[role="alert"]').textContent).toBe("Upload denied.");
    expect(element<HTMLButtonElement>('button[type="submit"]').disabled).toBe(false);
    expect(element("form").getAttribute("aria-busy")).toBe("false");
  });
});
