"use client";

import { useEffect, useState } from "react";

function isLocalAddress(origin: string) {
  try {
    const hostname = new URL(origin).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

export function RunModeSelector() {
  const [origin, setOrigin] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return (
    <details className="card">
      <summary style={{ cursor: "pointer", fontWeight: 800 }}>连接与访问说明（可选）</summary>
      <div className="stack-md" style={{ marginTop: 16 }}>
        <p className="helper-text">这里只说明如何访问 DreamSpirit，不会切换程序的联网方式。实际的网络开放范围由启动方式决定。</p>

        <div className="notice stack-sm">
          <span className="field-label">当前访问地址</span>
          <strong>{origin ?? "正在读取…"}</strong>
          {origin ? (
            <span className="helper-text">
              {isLocalAddress(origin)
                ? "当前正在通过本机地址访问。"
                : "当前不是本机地址，可能是局域网或隧道链接。若不是你主动开放，请检查启动方式。"}
            </span>
          ) : null}
        </div>

        <div className="stack-sm">
          <div style={{ fontWeight: 800 }}>自己在本机使用</div>
          <p className="helper-text">
            数据保存在运行 DreamSpirit 的这台电脑上。打开启动后终端显示的本机地址（通常以 http://localhost 开头）即可使用。
            不配置 API Key 也可以记录、编辑、导出和做本地共享审核；AI 功能需要在“AI 服务”中完成配置。
          </p>
        </div>

        <div className="stack-sm">
          <div style={{ fontWeight: 800 }}>让同一局域网或隧道里的设备访问</div>
          <p className="helper-text">
            启动时在启动脚本中选择“LAN or tunnel”，再让其他设备打开终端显示的局域网地址或隧道链接。
            别人提交的数据会写入这台电脑的数据库。
          </p>
        </div>
      </div>
    </details>
  );
}
