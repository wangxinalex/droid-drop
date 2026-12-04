import test from "node:test";
import assert from "node:assert/strict";
import { renderFileList } from "../src/file-list";
import type { FileEntry } from "../src/shared/types";

class ElementStub {
  className = "";
  textContent: string | null = "";
  title = "";
  src = "";
  alt = "";
  children: ElementStub[] = [];
  attributes: Record<string, string> = {};
  listeners: Record<string, () => void> = {};
  constructor(readonly tagName: string) {}
  append(...children: ElementStub[]) {
    this.children.push(...children);
  }
  replaceChildren(...children: ElementStub[]) {
    this.children = children;
  }
  setAttribute(name: string, value: string) {
    this.attributes[name] = value;
  }
  addEventListener(name: string, handler: () => void) {
    this.listeners[name] = handler;
  }
  click() {
    this.listeners.click?.();
  }
}

test("file rows use the appropriate Fluent icons and preserve their actions", () => {
  const original = globalThis.document;
  globalThis.document = {
    createElement: (tag: string) => new ElementStub(tag),
  } as unknown as Document;
  try {
    const folder: FileEntry = {
      name: "Documents",
      path: "/sdcard/Documents",
      isDirectory: true,
      modifiedAt: null,
    };
    const file: FileEntry = {
      name: "Notes.txt",
      path: "/sdcard/Notes.txt",
      isDirectory: false,
      modifiedAt: 1,
    };
    const calls: string[] = [];
    const container = new ElementStub("div");
    renderFileList(
      container as unknown as HTMLElement,
      [file, folder],
      "name",
      "asc",
      {
        openDirectory: (entry) => calls.push(`open:${entry.name}`),
        download: (entry) => calls.push(`download:${entry.name}`),
        rename: (entry) => calls.push(`rename:${entry.name}`),
        remove: (entry) => calls.push(`delete:${entry.name}`),
      },
    );
    const [folderRow, fileRow] = container.children;
    assert.equal(folderRow.children[0].children[0].tagName, "img");
    assert.match(folderRow.children[0].children[0].src, /folder\.svg$/);
    assert.match(fileRow.children[0].children[0].src, /document\.svg$/);
    assert.deepEqual(
      fileRow.children[2].children.map((button) =>
        button.children[0].src.split("/").pop(),
      ),
      ["download.svg", "edit.svg", "delete.svg"],
    );
    folderRow.children[0].click();
    fileRow.children[0].click();
    fileRow.children[2].children.forEach((button) => button.click());
    assert.deepEqual(calls, [
      "open:Documents",
      "download:Notes.txt",
      "download:Notes.txt",
      "rename:Notes.txt",
      "delete:Notes.txt",
    ]);
    assert.equal(
      fileRow.children[2].children[0].attributes["aria-label"],
      "保存 Notes.txt 到 Mac",
    );
  } finally {
    globalThis.document = original;
  }
});
