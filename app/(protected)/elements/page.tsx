import { redirect } from "next/navigation";

import { ElementsGraph } from "@/components/elements-graph";
import { elementTypeLabel } from "@/lib/constants";
import { getViewer } from "@/lib/demo";
import { getDreamsByUser } from "@/lib/dreams";

type ElementNode = {
  id: string;
  label: string;
  type: string;
  count: number;
  recentDreams: Array<{
    id: string;
    title: string;
  }>;
};

type ElementLink = {
  source: string;
  target: string;
  count: number;
};

function getNodeId(type: string, normalized: string) {
  return `${type}:${normalized}`;
}

export default async function ElementsPage({ searchParams }: { searchParams: Promise<{ element?: string }> }) {
  const viewer = await getViewer();
  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const { element: requested } = await searchParams;
  const dreams = await getDreamsByUser(viewer.id);
  const nodeMap = new Map<string, ElementNode>();
  const linkMap = new Map<string, ElementLink>();
  const typeMap = new Map<string, number>();

  for (const dream of dreams) {
    const dreamNodeIds = new Set<string>();

    for (const element of dream.elements) {
      const id = getNodeId(element.type, element.normalized);
      const existing = nodeMap.get(id);
      const count = element.count || 1;
      typeMap.set(element.type, (typeMap.get(element.type) ?? 0) + count);

      if (existing) {
        existing.count += count;
      } else {
        nodeMap.set(id, {
          id,
          label: element.value || element.normalized,
          type: element.type,
          count,
          recentDreams: []
        });
      }
      dreamNodeIds.add(id);
    }

    for (const id of dreamNodeIds) {
      const node = nodeMap.get(id);
      if (node && node.recentDreams.length < 3) {
        node.recentDreams.push({
          id: dream.id,
          title: dream.title
        });
      }
    }

    const ids = [...dreamNodeIds].sort();
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        const key = `${ids[i]}__${ids[j]}`;
        const existing = linkMap.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          linkMap.set(key, {
            source: ids[i],
            target: ids[j],
            count: 1
          });
        }
      }
    }
  }

  const ranked = [...nodeMap.values()].sort((a, b) => b.count - a.count);
  const selected = typeof requested === "string"
    ? ranked.find((node) => node.id === getNodeId(node.type, requested))
    : undefined;
  const nodes = ranked.slice(0, 14);
  // A report may link to an element below the graph's display limit.
  if (selected && !nodes.includes(selected)) nodes[nodes.length - 1] = selected;
  const nodeIds = new Set(nodes.map((node) => node.id));
  const links = [...linkMap.values()]
    .filter((link) => nodeIds.has(link.source) && nodeIds.has(link.target))
    .sort((a, b) => b.count - a.count)
    .slice(0, 28);
  const topElements = ranked.slice(0, 12);
  const typeStats = [...typeMap.entries()].sort((a, b) => b[1] - a[1]);
  const maxElementCount = Math.max(0, ...topElements.map((element) => element.count));
  const maxTypeCount = Math.max(0, ...typeStats.map(([, count]) => count));

  return (
    <div className="stack-lg">
      <header className="stack-sm">
        <h1 className="section-title">梦境元素图谱</h1>
        <p className="muted-text">圆点越大，出现越多。连线越粗，一起入梦的次数越多。选中圆点可以回看原文。</p>
      </header>

      <section className="app-panel graph-panel">
        <ElementsGraph nodes={nodes} links={links} initialId={selected?.id} key={selected?.id} />
      </section>

      {nodes.length > 0 ? (
        <section className="insights-grid">
          <div className="app-panel stack-md">
            <h2 className="panel-title">高频元素</h2>
            <p className="helper-text">以出现最多的元素为基准。</p>
            {topElements.map((element) => (
              <div className="stack-sm" key={element.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span>{element.label}</span>
                  <span className="helper-text">{element.count} 次</span>
                </div>
                <div
                  aria-label={`${element.label}出现 ${element.count} 次`}
                  aria-valuemax={maxElementCount}
                  aria-valuemin={0}
                  aria-valuenow={element.count}
                  className="progress-bar"
                  role="progressbar"
                >
                  <span style={{ width: `${maxElementCount ? (element.count / maxElementCount) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="app-panel stack-md">
            <h2 className="panel-title">元素类型</h2>
            <p className="helper-text">以出现最多的类型为基准。</p>
            {typeStats.map(([type, count]) => (
              <div className="stack-sm" key={type}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span>{elementTypeLabel(type)}</span>
                  <span className="helper-text">{count} 次</span>
                </div>
                <div
                  aria-label={`${elementTypeLabel(type)}元素出现 ${count} 次`}
                  aria-valuemax={maxTypeCount}
                  aria-valuemin={0}
                  aria-valuenow={count}
                  className="progress-bar"
                  role="progressbar"
                >
                  <span style={{ width: `${maxTypeCount ? (count / maxTypeCount) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="app-panel stack-md">
            <h2 className="panel-title">图谱概览</h2>
            <div className="metric-card">
              <div className="metric-label">展示元素</div>
              <div className="metric-value">{nodes.length}</div>
              <p className="helper-text">图中最多展示 14 个元素。</p>
            </div>
            <div className="metric-card">
              <div className="metric-label">共现关系</div>
              <div className="metric-value">{links.length}</div>
              <p className="helper-text">同一梦境中共同出现的元素组合。</p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
