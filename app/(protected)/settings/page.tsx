import { redirect } from "next/navigation";

import { AiConfigForm } from "@/components/ai-config-form";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { DreamPreferencesForm } from "@/components/dream-preferences-form";
import { RunModeSelector } from "@/components/run-mode-selector";
import { getRuntimeAiConfig, toSafeAiConfigResponse } from "@/lib/ai-config";
import { getReadOnlyMessage, getViewer } from "@/lib/demo";
import { getUserDreamPreferences } from "@/lib/dream-preferences";
import { getDreamsByUser } from "@/lib/dreams";
import { EXPERIENCE_ACCOUNT_EMAIL } from "@/lib/experience-account-constants";

export default async function SettingsPage() {
  const viewer = await getViewer();
  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const [dreams, aiConfig, dreamPreferences] = await Promise.all([
    getDreamsByUser(viewer.id),
    getRuntimeAiConfig(viewer.id),
    getUserDreamPreferences(viewer.id)
  ]);
  const readOnlyMessage = !viewer.canWrite ? getReadOnlyMessage("保存 AI 设置") : undefined;
  const preferencesReadOnlyMessage = !viewer.canWrite ? getReadOnlyMessage("保存梦境标签和主题规则") : undefined;
  const isExperienceAccount = viewer.email?.toLowerCase() === EXPERIENCE_ACCOUNT_EMAIL.toLowerCase();
  const displayViewerName = isExperienceAccount ? "DreamSpirit 体验账号" : viewer.name;
  const accountActionLabel = isExperienceAccount ? "重置体验数据" : "注销账号";
  const accountReadOnlyMessage = !viewer.canWrite ? getReadOnlyMessage(accountActionLabel) : undefined;

  return (
    <div className="settings-page stack-lg">
      <h1 className="section-title">设置</h1>

      <nav className="settings-nav" aria-label="设置页面导航">
        <a href="#ai">AI 服务</a>
        <a href="#preferences">日记偏好</a>
        <a href="#account">账号与导出</a>
      </nav>

      <section className="app-panel stack-lg settings-section" id="ai" aria-labelledby="settings-ai-title">
        <h2 className="panel-title" id="settings-ai-title">AI 服务</h2>

        <AiConfigForm
          initialConfig={toSafeAiConfigResponse(aiConfig)}
          isSharedAccount={isExperienceAccount}
          readOnly={!viewer.canWrite}
          readOnlyMessage={readOnlyMessage}
        />
      </section>

      <section className="app-panel stack-lg settings-section" id="preferences" aria-labelledby="settings-preferences-title">
        <div className="stack-sm">
          <h2 className="panel-title" id="settings-preferences-title">日记偏好</h2>
          <p className="muted-text">调整记录梦境时可用的情绪标签与主题规则。修改保存后，会用于新建日记和洞察统计。</p>
        </div>

        <DreamPreferencesForm
          initialEmotions={dreamPreferences.emotions}
          initialThemeRules={dreamPreferences.themeRules}
          readOnly={!viewer.canWrite}
          readOnlyMessage={preferencesReadOnlyMessage}
        />
      </section>

      <section className="app-panel stack-lg settings-section" id="account" aria-labelledby="settings-account-title">
        <div className="stack-sm">
          <h2 className="panel-title" id="settings-account-title">账号与导出</h2>
          <p className="muted-text">查看当前账号、备份日记，或管理账号中的数据。</p>
        </div>

        <div className="card stack-md">
          <div className="metric-label">当前账号</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>
            {viewer.isGuest ? "访客浏览" : displayViewerName || viewer.email || "未填写名称"}
          </div>
          <p className="helper-text">
            {viewer.isGuest ? "当前页面使用内置体验数据。" : viewer.email || "未读取到邮箱地址。"}
          </p>
          <div className="badge-row">
            {isExperienceAccount ? <span className="status-badge status-warning">多人共用体验账号</span> : null}
            <span className="status-badge">共 {dreams.length} 条梦境记录</span>
          </div>
        </div>

        <div className="card stack-md">
          <div style={{ fontWeight: 800 }}>导出日记</div>
          <p className="helper-text">下载 Markdown 备份，或生成适合用浏览器保存为 PDF 的打印报告。</p>
          <div className="button-row">
            <a className="button button-primary" href="/api/dreams/export" download>
              下载 Markdown
            </a>
            <a className="button button-secondary" href="/exports/print">
              打印 / 保存 PDF
            </a>
          </div>
        </div>

        <RunModeSelector />

        <div className="card danger-zone stack-md">
          <div style={{ fontWeight: 800 }}>{isExperienceAccount ? "重置体验数据" : "注销账号"}</div>
          <p className="helper-text">
            {isExperienceAccount
              ? "这是供多人共用的体验账号。重置会恢复示例日记与默认设置，并清除所有体验者新增或修改的数据，无法撤销。"
              : "注销会永久删除账号下的梦境、共享内容和设置，无法恢复。请先导出需要保留的日记。"}
          </p>
          <DeleteAccountButton
            accountEmail={viewer.email}
            disabled={!viewer.canWrite}
            disabledMessage={accountReadOnlyMessage}
            isExperienceAccount={isExperienceAccount}
          />
        </div>
      </section>
    </div>
  );
}
