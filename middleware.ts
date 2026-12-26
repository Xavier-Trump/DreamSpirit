import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getViewer } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { readDreamImage } from "@/lib/storage";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin"
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const missing = () => new NextResponse(null, { status: 404, headers });

  // Older installations may still have files under public/uploads. Never
  // let an encoded alias fall through to Next's static file handler.
  if (!pathname.startsWith("/uploads/")) {
    try {
      if (/^\/uploads(?:\/|$)/i.test(decodeURIComponent(pathname))) return missing();
    } catch {
      return missing();
    }
    return NextResponse.next();
  }
  if (request.method !== "GET" && request.method !== "HEAD") return missing();
  const viewer = await getViewer();
  if (!viewer) return missing();
  const asset = await prisma.dreamAsset.findFirst({
    where: {
      url: pathname,
      type: "IMAGE",
      status: "READY",
      dream: { userId: viewer.id, status: { not: "DELETED" } }
    },
    select: { id: true }
  });
  if (!asset) return missing();
  const image = await readDreamImage(pathname.slice("/uploads/".length));
  if (!image) return missing();
  return new NextResponse(request.method === "HEAD" ? null : image.bytes, {
    headers: { ...headers, "Content-Type": image.mimeType, "Content-Length": String(image.bytes.length) }
  });
}

export const config = {
  runtime: "nodejs",
  matcher: ["/uploads/:path*", "/(.*%.*)"]
};
