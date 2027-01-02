import { File, Paths, type FileHandle } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { getDocumentAsync } from "expo-document-picker";
import { real, validateSnapshot, type Snapshot } from "../db/challengeRepo";

// Versioned JSON header followed by each original photo, in manifest order.
const magic = "Toro45/1";
const maxHeader = 2 * 1024 * 1024;
function transfer(from: FileHandle, to: FileHandle, length: number) {
  while (length > 0) {
    const chunk = from.readBytes(Math.min(length, 256 * 1024));
    if (!chunk.length) throw Error("La copia está incompleta.");
    to.writeBytes(chunk);
    length -= chunk.length;
  }
}
function remove(file: File) {
  try {
    if (file.exists) file.delete();
  } catch (e) {
    console.warn(e);
  }
}
export async function exportBackup() {
  const { photos, ...records } = real.snapshot();
  const sources = photos.map((p) => new File(p.local_uri));
  const data: Snapshot = {
    ...records,
    photos: photos.map(({ milestone, angle, created_at }, i) => {
      const file = sources[i];
      if (!file.exists || !file.size)
        throw Error(
          "Falta una foto del reto. No se exportó una copia parcial.",
        );
      return {
        milestone,
        angle,
        created_at,
        size: file.size,
        extension: file.extension || ".jpg",
        checksum: file.md5 ?? "",
      };
    }),
  };
  validateSnapshot(data);
  const header = new TextEncoder().encode(JSON.stringify({ magic, data }));
  if (header.length > maxHeader)
    throw Error("La copia excede el tamaño admitido.");
  const file = new File(
    Paths.cache,
    "Toro45-" + new Date().toISOString().replace(/[:.]/g, "-") + ".toro45",
  );
  file.create();
  try {
    const out = file.open();
    try {
      const prefix = new Uint8Array(4);
      new DataView(prefix.buffer).setUint32(0, header.length);
      out.writeBytes(prefix);
      out.writeBytes(header);
      sources.forEach((source, i) => {
        const input = source.open();
        try {
          transfer(input, out, data.photos[i].size);
        } finally {
          input.close();
        }
      });
    } finally {
      out.close();
    }
    if (
      file.size !==
      4 + header.length + data.photos.reduce((n, p) => n + p.size, 0)
    )
      throw Error("No se pudo guardar la copia completa.");
  } catch (e) {
    remove(file);
    throw e;
  }
  // Android may still be reading the shared file after the chooser closes.
  await shareAsync(file.uri, {
    mimeType: "application/octet-stream",
    dialogTitle: "Guardar copia de Toro 45",
  });
}
export async function importBackup(
  confirm: (data: Snapshot) => Promise<boolean>,
) {
  const result = await getDocumentAsync({
    copyToCacheDirectory: true,
    multiple: false,
    type: "*/*",
  });
  if (result.canceled) return false;
  const file = new File(result.assets[0].uri);
  if (!file.uri.startsWith(Paths.cache.uri))
    throw Error("No se pudo preparar la copia local.");
  const staged: File[] = [];
  try {
    const input = file.open();
    try {
      const prefix = input.readBytes(4);
      const length =
        prefix.length === 4
          ? new DataView(prefix.buffer, prefix.byteOffset, 4).getUint32(0)
          : 0;
      if (!length || length > maxHeader || length + 4 > file.size)
        throw Error("Selecciona una copia .toro45 válida.");
      const parsed = JSON.parse(
        new TextDecoder().decode(input.readBytes(length)),
      );
      if (parsed.magic !== magic) throw Error("Versión de copia incompatible.");
      const data: Snapshot = parsed.data;
      validateSnapshot(data);
      if (
        file.size !==
        4 + length + data.photos.reduce((n, p) => n + p.size, 0)
      )
        throw Error("La copia está incompleta.");
      if (!(await confirm(data))) return false;
      const old = real.read()?.photos ?? [];
      const stamp = Date.now();
      data.photos.forEach((photo, i) => {
        const target = new File(
          Paths.document,
          "toro-restored-" + stamp + "-" + i + photo.extension,
        );
        target.create();
        staged.push(target);
        const out = target.open();
        try {
          transfer(input, out, photo.size);
        } finally {
          out.close();
        }
        if (target.md5 !== photo.checksum)
          throw Error("Una foto está dañada. Se conserva el reto anterior.");
      });
      real.restore(
        data,
        staged.map((f) => f.uri),
      );
      staged.length = 0;
      for (const p of old)
        if (p.local_uri.startsWith(Paths.document.uri))
          remove(new File(p.local_uri));
      return true;
    } finally {
      input.close();
    }
  } finally {
    staged.forEach(remove);
    remove(file);
  }
}
