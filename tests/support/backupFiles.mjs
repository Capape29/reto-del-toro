import { createHash } from "node:crypto";
export const Paths = { cache: { uri: "cache/" }, document: { uri: "doc/" } };
export const files = new Map();
export class File {
  constructor(path, name) {
    this.uri = name ? path.uri + name : path;
  }
  get exists() {
    return files.has(this.uri);
  }
  get size() {
    return files.get(this.uri)?.length ?? 0;
  }
  get extension() {
    return ".jpg";
  }
  get md5() {
    return createHash("md5").update(files.get(this.uri)).digest("hex");
  }
  create() {
    if (this.exists) throw Error("exists");
    files.set(this.uri, Buffer.alloc(0));
  }
  delete() {
    files.delete(this.uri);
  }
  open() {
    let pos = 0;
    return {
      readBytes: (length) => {
        const chunk = files.get(this.uri).subarray(pos, pos + length);
        pos += chunk.length;
        return chunk;
      },
      writeBytes: (b) =>
        files.set(this.uri, Buffer.concat([files.get(this.uri), b])),
      close() {},
    };
  }
}
export async function shareAsync(uri) {
  files.set("copy", Buffer.from(files.get(uri)));
}
export async function getDocumentAsync() {
  files.set("cache/picked", Buffer.from(files.get("copy")));
  return { canceled: false, assets: [{ uri: "cache/picked" }] };
}
