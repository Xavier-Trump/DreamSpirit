import Link from "next/link";
import { redirect } from "next/navigation";

import { getViewer } from "@/lib/demo";
import { getInsightSummary } from "@/lib/insights";

type MonthlyPoint = {
  month: string;
  count: number;
};

function getRecentMonthlyTrend(points: MonthlyPoint[]) {
  const validPoints = points
    .filter(({ month }) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month))
    .sort((a, b) => a.month.localeCompare(b.month));

  if (validPoints.length === 0) {
    return [];
  }

  const countsByMonth = new Map(validPoints.map(({ month, count }) => [month, count]));
  const latestMonth = validPoints[validPoints.length - 1].month;
  const latestMonthIndex = Number(latestMonth.slice(0, 4)) * 12 + Number(latestMonth.slice(5, 7)) - 1;

  return Array.from({ length: 6 }, (_, index) => {
    const monthIndex = latestMonthIndex - 5 + index;
    const year = Math.floor(monthIndex / 12);
    const month = String((monthIndex % 12) + 1).padStart(2, "0");
    const key = `${String(year).padStart(4, "0")}-${month}`;

    return {
      month: key,
      count: countsByMonth.get(key) ?? 0
    };
  });
}

function getPercent(count: number, total: number) {
  if (total <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, (count / total) * 100));
}

function ProgressRow({
  label,
  count,
  total,
  progressLabel,
  href,
  linkLabel
}: {
  label: string;
  count: number;
  total: number;
  progressLabel: string;
  href?: string;
  linkLabel?: string;
}) {
  const percent = getPercent(count, total);
  const content = (
    <>
      <div className="report-row-label">
        <span>{label}</span>
        <span className="helper-text">{count} / {total}</span>
      </div>
      <div
        className="progress-bar report-progress"
        role={href ? undefined : "progressbar"}
        aria-hidden={href ? true : undefined}
        aria-label={href ? undefined : progressLabel}
        aria-valuemin={href ? undefined : 0}
        aria-valuemax={href ? undefined : 100}
        aria-valuenow={href ? undefined : Math.round(percent)}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        className="stack-sm report-row report-row-link"
        href={href}
        aria-label={linkLabel ?? progressLabel}
      >
        {content}
      </Link>
    );
  }

  return <div className="stack-sm report-row">{content}</div>;
}

export default async function InsightsPage() {
  const viewer = await getViewer();
  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const summary = await getInsightSummary(viewer.id);
  const hasDreams = summary.totals.dreams > 0;
  const recentTrend = getRecentMonthlyTrend(summary.monthlyTrend);
  const maxMonthlyCount = Math.max(1, ...recentTrend.map((item) => item.count));
  const topBenchmark = summary.benchmarkThemes
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)[0];

  return (
    <div className="stack-lg report-page">
      <section className="app-panel stack-lg report-header">
        <div className="report-heading">
          <h1 className="section-title">梦境洞察</h1>
        </div>

        <dl className="report-counts" aria-label="梦境统计">
          <div className="report-count">
            <dt>梦境</dt>
            <dd className="report-count-value">{summary.totals.dreams}</dd>
          </div>
          <div className="report-count">
            <dt>已解析</dt>
            <dd className="report-count-value">{summary.totals.analyzedDreams}</dd>
          </div>
          <div className="report-count">
            <dt>重复梦境</dt>
            <dd className="report-count-value">{summary.totals.recurringDreams}</dd>
          </div>
          <div className="report-count">
            <dt>现实关联</dt>
            <dd className="report-count-value">{summary.totals.realityConnections}</dd>
          </div>
        </dl>

        {!hasDreams ? (
          <div className="report-empty stack-sm">
            <p className="muted-text">还没有可分析的梦境。</p>
            {viewer.canWrite ? (
              <div>
                <Link className="button button-primary" href="/dreams/new">
                  记录第一个梦境
                </Link>
              </div>
            ) : (
              <p className="helper-text">访客模式为只读，暂不能创建梦境记录。</p>
            )}
          </div>
        ) : null}
      </section>

      {hasDreams ? (
        <>
          <section className="app-panel stack-md report-trend-panel" aria-labelledby="monthly-trend-title">
            <div className="report-card-heading">
              <h2 className="panel-title" id="monthly-trend-title">月度趋势</h2>
              <span className="helper-text">截至最近一条记录的 6 个月 · UTC</span>
            </div>
            <ol className="report-trend" aria-label="最近六个 UTC 自然月的梦境数量">
              {recentTrend.map((item) => {
                const monthNumber = Number(item.month.slice(5, 7));
                return (
                  <li className="trend-column" key={item.month}>
                    <span className="trend-count">{item.count} 条</span>
                    <span className="trend-track" aria-hidden="true">
                      <span
                        className="trend-bar"
                        style={{ height: `${(item.count / maxMonthlyCount) * 100}%` }}
                      />
                    </span>
                    <time
                      className="trend-month"
                      dateTime={item.month}
                      title={`${item.month} · UTC`}
                      aria-label={`${item.month.slice(0, 4)} 年 ${monthNumber} 月（UTC）`}
                    >
                      {monthNumber} 月
                    </time>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="insights-grid report-grid" aria-label="主题与情绪分析">
            <article className="app-panel stack-md report-card">
              <div className="report-card-heading">
                <h2 className="panel-title">高频主题</h2>
                <span className="helper-text">占已解析 {summary.totals.analyzedDreams} 条</span>
              </div>
              {summary.topThemes.length === 0 ? (
                <p className="helper-text">
                  {summary.totals.analyzedDreams === 0
                    ? "完成梦境解析后显示主题。"
                    : "已解析的梦境中未提取到主题。"}
                </p>
              ) : (
                summary.topThemes.map((theme) => (
                  <ProgressRow
                    key={theme.label}
                    label={theme.label}
                    count={theme.count}
                    total={summary.totals.analyzedDreams}
                    progressLabel={`${theme.label}主题占比`}
                  />
                ))
              )}
            </article>

            <article className="app-panel stack-md report-card">
              <div className="report-card-heading">
                <h2 className="panel-title">情绪分布</h2>
                <span className="helper-text">占全部 {summary.totals.dreams} 条</span>
              </div>
              {summary.emotionDistribution.length === 0 ? (
                <p className="helper-text">记录中未标记情绪。</p>
              ) : (
                summary.emotionDistribution.map((emotion) => (
                  <ProgressRow
                    key={emotion.label}
                    label={emotion.label}
                    count={emotion.count}
                    total={summary.totals.dreams}
                    progressLabel={`${emotion.label}情绪占比`}
                    href={`/timeline?emotion=${encodeURIComponent(emotion.label)}`}
                    linkLabel={`查看“${emotion.label}”情绪的时间轴：${emotion.count} / ${summary.totals.dreams} 条`}
                  />
                ))
              )}
            </article>

            <article className="app-panel stack-md report-card">
              <div className="report-card-heading">
                <h2 className="panel-title">常见主题对比</h2>
                <span className="helper-text">正文提及 / 全部 {summary.totals.dreams} 条</span>
              </div>
              {summary.benchmarkThemes.length === 0 ? (
                <p className="helper-text">尚未配置常见主题规则。</p>
              ) : (
                summary.benchmarkThemes.map((item) => (
                  <ProgressRow
                    key={item.key}
                    label={item.label}
                    count={item.count}
                    total={summary.totals.dreams}
                    progressLabel={`${item.label}正文提及占比`}
                  />
                ))
              )}
            </article>
          </section>

          <section className="insights-grid report-grid" aria-label="元素、压力与记录建议">
            <article className="app-panel stack-md report-card">
              <div className="report-card-heading">
                <h2 className="panel-title">高频元素</h2>
                <Link className="link-inline" href="/elements">元素图谱</Link>
              </div>
              {summary.topElements.length === 0 ? (
                <p className="helper-text">
                  {summary.totals.analyzedDreams === 0
                    ? "完成梦境解析后显示高频元素。"
                    : "当前记录中暂无可统计元素。"}
                </p>
              ) : (
                summary.topElements.map((element) => (
                  <Link className="report-row report-row-link" href={{ pathname: "/elements", query: { element: element.label } }} key={element.label}>
                    <span>{element.label}</span>
                    <span className="helper-text">{element.count} 次</span>
                  </Link>
                ))
              )}
            </article>

            <article className="app-panel stack-md report-card">
              <div className="report-card-heading">
                <h2 className="panel-title">压力模式</h2>
                <span className="helper-text">占已解析 {summary.totals.analyzedDreams} 条</span>
              </div>
              {summary.stressPatterns.length === 0 ? (
                <p className="helper-text">
                  {summary.totals.analyzedDreams === 0
                    ? "完成梦境解析后显示压力源。"
                    : "已解析的梦境暂未识别出压力源。"}
                </p>
              ) : (
                summary.stressPatterns.map((item) => (
                  <ProgressRow
                    key={item.label}
                    label={item.label}
                    count={item.count}
                    total={summary.totals.analyzedDreams}
                    progressLabel={`${item.label}压力模式占比`}
                  />
                ))
              )}
            </article>

            <article className="app-panel stack-md report-card">
              <h2 className="panel-title">记录建议</h2>
              {summary.benchmarkThemes.length === 0 ? (
                <p className="helper-text">尚未配置常见主题规则，暂无关键词观察。</p>
              ) : topBenchmark ? (
                <p className="muted-text">
                  关键词规则匹配最多的是“{topBenchmark.label}”（{topBenchmark.count} / {summary.totals.dreams} 条），可继续记录它的出现情境。
                </p>
              ) : (
                <p className="helper-text">关键词规则暂未在梦境正文中匹配到常见主题。</p>
              )}
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}
