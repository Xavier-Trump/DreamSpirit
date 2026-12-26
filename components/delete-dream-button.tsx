"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type DeleteDreamResponse = {
  error?: unknown;
};

async function readDeleteError(response: Response) {
  let result: DeleteDreamResponse | null = null;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (response.status === 401) {
    return "登录状态已失效，请重新登录后再试。";
  }

  const serverMessage = typeof result?.error === "string" ? result.error.trim() : "";
  if (serverMessage && /[\u3400-\u9fff]/u.test(serverMessage)) {
    return serverMessage;
  }

  if (response.status === 404) {
    return "这条梦境不存在或已被删除。";
  }

  return "删除失败，请稍后重试。";
}

export function DeleteDreamButton({
  dreamId,
  disabled = false,
  disabledMessage
}: {
  dreamId: string;
  disabled?: boolean;
  disabledMessage?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="stack-sm">
      <button
        aria-busy={pending}
        className="delete-entry"
        disabled={disabled || pending}
        onClick={async () => {
          if (!window.confirm("确认删除这条梦境吗？它会从主列表移除。如果它已分享到社区，公开版本仍会保留。")) {
            return;
          }

          setError(null);
          setPending(true);

          try {
            const response = await fetch(`/api/dreams/${dreamId}`, {
              method: "DELETE"
            });

            if (!response.ok) {
              setError(await readDeleteError(response));
              return;
            }

            router.push("/app");
            router.refresh();
          } catch {
            setError("删除失败，请检查网络后重试。");
          } finally {
            setPending(false);
          }
        }}
        type="button"
      >
        <Trash2 aria-hidden="true" size={15} />
        {pending ? "正在删除…" : "删除梦境"}
      </button>
      {disabledMessage ? <div className="helper-text">{disabledMessage}</div> : null}
      {error ? <div className="notice danger-zone" role="alert">{error}</div> : null}
    </div>
  );
}
