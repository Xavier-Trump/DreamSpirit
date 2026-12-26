import { randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";
import { downloadCover } from "@/lib/remote-image";

const maxImageBytes = 16 * 1024 * 1024;
const legacyDirectory = path.resolve("public", "uploads");
const privateDirectory = path.resolve(env.LOCAL_UPLOAD_DIR.trim() || "./tmp/uploads");

function imageType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

function assertPrivateDirectory(directory: string, publicRoot: string) {
  const relative = path.relative(publicRoot, directory);
  if (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep)) {
    throw new Error("LOCAL_UPLOAD_DIR 必须位于 public 目录之外。");
  }
}

async function privateUploadPath() {
  assertPrivateDirectory(privateDirectory, path.resolve("public"));
  await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
  const directory = await realpath(privateDirectory);
  assertPrivateDirectory(directory, await realpath("public"));
  return directory;
}

function parseImageUrl(value?: string | null) {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.username || url.password) return null;
  return url.protocol === "https:" || url.protocol === "http:" ? url : null;
}

export async function saveDreamImage(fileName: string, image: { b64?: string | null; url?: string | null }) {
  if (!/^[a-zA-Z0-9_-]+$/.test(fileName)) throw new Error("无效的图片文件名。");
  const remoteUrl = parseImageUrl(image.url);
  if (env.STORAGE_MODE !== "local") {
    if (remoteUrl) return { url: remoteUrl.href, mimeType: "image/png" };
    throw new Error("当前仅启用本地文件存储。");
  }

  let bytes: Buffer | null = null;
  if (image.b64) {
    if (image.b64.length > 4 * Math.ceil(maxImageBytes / 3)) throw new Error("图片超过 16 MiB。");
    bytes = Buffer.from(image.b64, "base64");
  }
  if ((!bytes || !imageType(bytes)) && remoteUrl) {
    bytes = await downloadCover(remoteUrl, maxImageBytes);
  }
  const type = bytes && imageType(bytes);
  if (!bytes || !type) {
    if (remoteUrl) return { url: remoteUrl.href, mimeType: "image/png" };
    throw new Error("未收到有效的 PNG、JPEG 或 WebP 图片。");
  }
  if (bytes.length > maxImageBytes) throw new Error("图片超过 16 MiB。");

  const directory = await privateUploadPath();
  const name = fileName + "." + type;
  const temporary = path.join(directory, randomUUID() + ".tmp");
  try {
    await writeFile(temporary, bytes, { flag: "wx", mode: 0o600 });
    await rename(temporary, path.join(directory, name));
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
  return { url: "/uploads/" + name, mimeType: "image/" + type };
}

export async function readDreamImage(name: string) {
  if (!/^dream-[a-zA-Z0-9_-]+\.(png|jpeg|webp)$/.test(name)) return null;
  for (const directory of [privateDirectory, legacyDirectory]) {
    try {
      const bytes = await readFile(path.join(directory, name));
      const type = imageType(bytes);
      if (!type) return null;
      return { bytes, mimeType: "image/" + type };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}
