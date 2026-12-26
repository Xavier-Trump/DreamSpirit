"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Expand, X } from "lucide-react";

type PictureProps = { url: string; title: string; thumbnail?: boolean };

export function DreamPicture({ url, title, thumbnail = false }: PictureProps) {
  const [failedUrl, setFailedUrl] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const alt = title + "的梦境画面";
  if (url === failedUrl || !/^(?:https?:\/\/|\/(?!\/))/.test(url)) {
    return thumbnail ? null : <p className="helper-text picture-error">画面暂时无法加载，请稍后重试。</p>;
  }
  // Private covers need the viewer's session. Only public brand images use the optimizer.
  const artwork = (
    <Image
      fill
      src={url}
      alt={thumbnail ? "" : alt}
      unoptimized={!url.startsWith("/brand/")}
      sizes={thumbnail ? "(max-width: 700px) 100vw, 420px" : "(max-width: 900px) 100vw, 640px"}
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
    />
  );
  if (thumbnail) return <div className="entry-thumbnail">{artwork}</div>;
  return (
    <>
      <button type="button" className="dream-picture" aria-label="放大梦境画面" onClick={() => dialog.current?.showModal()}>
        {artwork}<Expand aria-hidden size={18} />
      </button>
      <dialog className="picture-viewer" ref={dialog} aria-label={alt}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <button type="button" aria-label="关闭大图" onClick={() => dialog.current?.close()}><X /></button>
        <Image
          unoptimized
          src={url}
          alt={alt}
          width={0}
          height={0}
          style={{ width: "auto", height: "auto" }}
          referrerPolicy="no-referrer"
        />
      </dialog>
    </>
  );
}
