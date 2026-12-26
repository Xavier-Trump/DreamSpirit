"use client";

import { signOut } from "next-auth/react";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";

type DeleteAccountButtonProps = {
  accountEmail?: string | null;
  disabled?: boolean;
  disabledMessage?: string;
  isExperienceAccount?: boolean;
};

type AccountActionResponse = {
  error?: unknown;
};

function containsChinese(value: string) {
  return /[\u3400-\u9fff]/u.test(value);
}

async function readAccountActionError(response: Response, fallback: string) {
  let result: AccountActionResponse | null = null;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (response.status === 401) {
    return "登录状态已失效，请重新登录后再试。";
  }

  const serverMessage = typeof result?.error === "string" ? result.error.trim() : "";
  return serverMessage && containsChinese(serverMessage) ? serverMessage : fallback;
}

export function DeleteAccountButton({
  accountEmail,
  disabled = false,
  disabledMessage,
  isExperienceAccount = false
}: DeleteAccountButtonProps) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const normalizedConfirmEmail = confirmEmail.trim().toLowerCase();
  const normalizedAccountEmail = (accountEmail || "").trim().toLowerCase();
  const emailMatches = Boolean(normalizedAccountEmail) && normalizedConfirmEmail === normalizedAccountEmail;
  const actionLabel = isExperienceAccount ? "重置体验数据" : "注销账号";
  const pendingLabel = isExperienceAccount ? "正在重置…" : "正在注销…";
  const unavailableMessage = disabledMessage || `当前状态暂不支持${actionLabel}。`;
  const failureMessage = isExperienceAccount ? "重置体验数据失败，请稍后重试。" : "注销账号失败，请稍后重试。";

  useEffect(() => {
    if (!open) {
      return;
    }

    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) {
        setOpen(false);
        setConfirmEmail("");
        setMessage(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, pending]);

  function closeModal() {
    if (pending) {
      return;
    }

    setOpen(false);
    setConfirmEmail("");
    setMessage(null);
  }

  function confirmDelete() {
    setMessage(null);

    if (disabled) {
      setMessage(unavailableMessage);
      return;
    }

    if (!emailMatches) {
      setMessage(`请输入当前账号邮箱后再确认${actionLabel}。`);
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/account", {
          method: "DELETE"
        });

        if (!response.ok) {
          setMessage(await readAccountActionError(response, failureMessage));
          return;
        }
      } catch {
        setMessage(isExperienceAccount ? "重置失败，请检查网络后重试。" : "注销失败，请检查网络后重试。");
        return;
      }

      try {
        await signOut({
          callbackUrl: "/sign-in"
        });
      } catch {
        setMessage(
          isExperienceAccount
            ? "体验数据已重置，但自动退出登录失败，请刷新页面或手动退出。"
            : "账号已注销，但自动退出登录失败，请刷新页面或手动退出。"
        );
      }
    });
  }

  return (
    <div className="stack-md">
      <button
        className="button button-secondary"
        type="button"
        onClick={() => {
          setOpen(true);
          setConfirmEmail("");
          setMessage(disabled ? unavailableMessage : null);
        }}
      >
        {actionLabel}
      </button>
      {disabledMessage ? <div className="helper-text">{disabledMessage}</div> : null}
      {message && !open ? <div className="notice danger-zone" role="alert">{message}</div> : null}

      {open ? createPortal(
        <div className="auth-modal-backdrop" role="presentation" onMouseDown={closeModal} onWheel={(event) => event.stopPropagation()}>
          <div
            className="auth-modal account-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="auth-modal-header">
              <h2 className="panel-title" id="delete-account-title">
                {actionLabel}
              </h2>
              <button className="auth-modal-close" disabled={pending} type="button" aria-label="关闭" onClick={closeModal}>
                ×
              </button>
            </div>

            <div className="stack-md">
              <div className="notice danger-zone" id="delete-account-warning">
                {isExperienceAccount
                  ? "重置后，体验账号会恢复示例日记与默认设置，并清除所有体验者新增或修改的日记、共享内容、任务记录、AI 设置和偏好。此操作无法撤销。"
                  : "注销后，账号下的私有梦境、共享记录、任务记录与个人设置都会被清除。此操作不可撤销，请确认已经完成必要导出。"}
              </div>

              <label className="field-group">
                <span className="field-label">用于确认的账号邮箱</span>
                <span className="account-delete-email">{accountEmail || "未读取到邮箱"}</span>
                <input
                  aria-describedby="delete-account-warning"
                  autoComplete="off"
                  className="field-input"
                  disabled={pending || disabled || !accountEmail}
                  onChange={(event) => {
                    setConfirmEmail(event.target.value);
                    if (message) {
                      setMessage(null);
                    }
                  }}
                  placeholder="输入当前账号邮箱以确认"
                  value={confirmEmail}
                />
              </label>

              {message ? <div className="notice danger-zone" role="alert">{message}</div> : null}

              <div className="button-row account-delete-actions">
                <button className="button button-secondary" disabled={pending} type="button" onClick={closeModal}>
                  取消
                </button>
                <button
                  className="button button-primary"
                  disabled={pending || disabled || !emailMatches}
                  type="button"
                  onClick={confirmDelete}
                >
                  {pending ? pendingLabel : `确认${actionLabel}`}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      ) : null}
    </div>
  );
}
