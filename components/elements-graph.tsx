"use client";

import Link from "next/link";
import type { KeyboardEvent } from "react";
import { useMemo, useState } from "react";

import { elementTypeLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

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

const graphWidth = 520;
const graphHeight = 520;
const nodePalette = new Map([
  ["character", "#f2a7a4"],
  ["location", "#b9acff"],
  ["object", "#82dfcf"],
  ["action", "#f2c277"],
  ["weather", "#93c6ff"],
  ["state", "#da9ee0"]
]);

function nodeColor(type: string) {
  return nodePalette.get(type) ?? "#cbd8f1";
}

function linkKey(link: ElementLink) {
  return `${link.source}-${link.target}`;
}

type GraphProps = { nodes: ElementNode[]; links: ElementLink[]; initialId?: string };

export function ElementsGraph({ nodes, links, initialId }: GraphProps) {
  const [selectedId, setSelectedId] = useState(initialId ?? nodes[0]?.id ?? "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const positionedNodes = useMemo(() => {
    const centerX = graphWidth / 2;
    const centerY = graphHeight / 2;

    const maxCount = Math.max(1, ...nodes.map((node) => node.count));

    return nodes.map((node, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(1, nodes.length) - Math.PI / 2;
      // Stagger crowded nodes and round coordinates for identical server and browser markup.
      const radius = nodes.length === 1 ? 0 : nodes.length > 9 && index % 2 ? 116 : 192;
      return {
        ...node,
        x: Math.round(centerX + Math.cos(angle) * radius),
        y: Math.round(centerY + Math.sin(angle) * radius),
        r: Math.round(7 + (node.count / maxCount) * 8),
        color: nodeColor(node.type)
      };
    });
  }, [nodes]);

  const nodeMap = new Map(positionedNodes.map((node) => [node.id, node]));
  const activeId = hoveredId || selectedId || positionedNodes[0]?.id || "";
  const selectedNode = nodeMap.get(selectedId);
  const hoveredNode = hoveredId ? nodeMap.get(hoveredId) : null;

  function getRelatedIds(nodeId: string) {
    return new Set(
      links.flatMap((link) => {
        if (link.source === nodeId) {
          return [link.target];
        }
        if (link.target === nodeId) {
          return [link.source];
        }
        return [];
      })
    );
  }

  const activeRelatedIds = getRelatedIds(activeId);
  const activeLinks = links.filter((link) => link.source === activeId || link.target === activeId);
  const relatedLinks = links
    .flatMap((link) => {
      if (link.source === selectedId) {
        return [{ id: link.target, count: link.count }];
      }
      if (link.target === selectedId) {
        return [{ id: link.source, count: link.count }];
      }
      return [];
    })
    .filter((related) => nodeMap.has(related.id))
    .sort((a, b) => b.count - a.count);
  const strongestRelatedIds = new Set(
    [...activeLinks]
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .flatMap((link) => {
        if (link.source === activeId) {
          return [link.target];
        }
        if (link.target === activeId) {
          return [link.source];
        }
        return [];
      })
  );

  function selectNode(id: string) {
    setSelectedId(id);
    setHoveredId(null);
  }

  function selectByOffset(element: SVGGElement, currentId: string, offset: number) {
    const currentIndex = positionedNodes.findIndex((node) => node.id === currentId);
    const nextIndex = (Math.max(0, currentIndex) + offset + positionedNodes.length) % positionedNodes.length;
    selectNode(positionedNodes[nextIndex].id);
    element.parentElement?.querySelectorAll<SVGGElement>(".graph-node")[nextIndex]?.focus();
  }

  function handleNodeKeyDown(event: KeyboardEvent<SVGGElement>, nodeId: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectNode(nodeId);
      return;
    }

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      selectByOffset(event.currentTarget, nodeId, 1);
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      selectByOffset(event.currentTarget, nodeId, -1);
    }
  }

  function nodeState(nodeId: string) {
    if (activeId === nodeId) {
      return "active";
    }

    if (strongestRelatedIds.has(nodeId)) {
      return "strong";
    }

    if (activeRelatedIds.has(nodeId)) {
      return "related";
    }

    return "muted";
  }

  function isLinkActive(link: ElementLink) {
    return activeId === link.source || activeId === link.target;
  }

  const tooltipX = hoveredNode ? Math.min(graphWidth - 156, Math.max(18, hoveredNode.x + hoveredNode.r + 14)) : 0;
  const tooltipY = hoveredNode ? Math.min(graphHeight - 78, Math.max(18, hoveredNode.y - hoveredNode.r - 16)) : 0;

  if (nodes.length === 0) {
    return (
      <div className="card">
        <div style={{ fontWeight: 800 }}>暂无元素数据</div>
        <p className="helper-text">先为梦境生成 AI 解析，系统会提取人物、地点、物品和动作。</p>
      </div>
    );
  }

  return (
    <div className="graph-layout">
      <div className="graph-canvas" role="group" aria-label="梦境元素关系图谱">
        <div className="graph-legend">
          {[...new Set(nodes.map((node) => node.type))].map((type) => (
            <span key={type}><i style={{ backgroundColor: nodeColor(type) }} />{elementTypeLabel(type)}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="element-svg">
          <defs>
            <filter id="graph-node-glow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="0 0 0 0 0.42 0 0 0 0 0.83 0 0 0 0 0.81 0 0 0 0.58 0"
              />
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="graph-radar-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(109, 211, 206, 0.2)" />
              <stop offset="68%" stopColor="rgba(109, 211, 206, 0.05)" />
              <stop offset="100%" stopColor="rgba(109, 211, 206, 0)" />
            </radialGradient>
          </defs>

          <circle className="graph-radar" cx={graphWidth / 2} cy={graphHeight / 2} r="214" fill="url(#graph-radar-glow)" />
          <circle className="graph-orbit" cx={graphWidth / 2} cy={graphHeight / 2} r="194" />
          <circle className="graph-orbit graph-orbit-soft" cx={graphWidth / 2} cy={graphHeight / 2} r="126" />

          <g className="graph-links">
            {links.map((link) => {
              const source = nodeMap.get(link.source);
              const target = nodeMap.get(link.target);
              if (!source || !target) {
                return null;
              }

              return (
                <line
                  key={linkKey(link)}
                  className={cn("graph-link", isLinkActive(link) && "active")}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  strokeWidth={Math.min(8, 1 + link.count * 1.5)}
                />
              );
            })}
          </g>

          <g className="graph-active-links">
            {activeLinks.map((link) => {
              const source = nodeMap.get(link.source);
              const target = nodeMap.get(link.target);
              if (!source || !target) {
                return null;
              }

              return (
                <line
                  key={`glow-${linkKey(link)}`}
                  className="graph-link-glow"
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  strokeWidth={Math.min(14, 5 + link.count * 1.9)}
                />
              );
            })}
          </g>

          <g className="graph-nodes">
            {positionedNodes.map((node, index) => {
              const selected = selectedId === node.id;
              const state = nodeState(node.id);
              return (
                <g
                  key={node.id}
                  aria-label={`${node.label}，${elementTypeLabel(node.type)}，出现 ${node.count} 次`}
                  className={cn("graph-node", selected && "selected", state)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => selectNode(node.id)}
                  onFocus={() => setHoveredId(node.id)}
                  onKeyDown={(event) => handleNodeKeyDown(event, node.id)}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-pressed={selected}
                  role="button"
                  style={{ animationDelay: `${index * 42}ms` }}
                  tabIndex={0}
                  transform={`translate(${node.x} ${node.y})`}
                >
                  <circle className="graph-node-halo" r={node.r + 14} fill={node.color} />
                  <circle className="graph-node-pulse" r={node.r + 4} />
                  <circle className="graph-node-core" r={node.r} fill={node.color} filter={state === "active" ? "url(#graph-node-glow)" : undefined} />
                  <text y={node.r + 25} textAnchor="middle">
                    {Array.from(node.label).length > 4 ? Array.from(node.label).slice(0, 3).join("") + "…" : node.label}
                  </text>
                </g>
              );
            })}
          </g>

          {hoveredNode ? (
            <g className="graph-tooltip" transform={`translate(${tooltipX} ${tooltipY})`}>
              <rect width="138" height="64" rx="12" />
              <text x="14" y="24" className="graph-tooltip-title">
                {Array.from(hoveredNode.label).slice(0, 7).join("")}
              </text>
              <text x="14" y="46" className="graph-tooltip-meta">
                {elementTypeLabel(hoveredNode.type)} · {hoveredNode.count} 次
              </text>
            </g>
          ) : null}
        </svg>
      </div>

      <aside className="graph-side card stack-md">
        <div className="graph-side-content" key={selectedId}>
          <div>
            <div className="field-label">当前元素</div>
            <div className="panel-title" style={{ fontSize: 24 }}>
              {selectedNode?.label ?? "未选择"}
            </div>
          </div>
          {selectedNode ? (
            <>
              <div className="badge-row">
                <span className="chip">类型：{elementTypeLabel(selectedNode.type)}</span>
                <span className="chip">出现：{selectedNode.count} 次</span>
              </div>
              <div>
                <div className="field-label">关联元素</div>
                <p className="helper-text">数字表示它们在多少条梦里一起出现。</p>
                <div className="badge-row" style={{ marginTop: 10 }}>
                  {relatedLinks.map((related) => {
                    const node = nodeMap.get(related.id);
                    return node ? (
                      <button
                        key={related.id}
                        aria-label={`${node.label}，${related.count} 条共同梦境`}
                        className="chip graph-chip"
                        type="button"
                        onClick={() => selectNode(related.id)}
                        onMouseEnter={() => setHoveredId(related.id)}
                        onMouseLeave={() => setHoveredId(null)}
                      >
                        {node.label}
                        <span className="helper-text"> · {related.count} 条</span>
                      </button>
                    ) : null;
                  })}
                  {relatedLinks.length === 0 ? <span className="helper-text">暂无关联。</span> : null}
                </div>
              </div>
              <div>
                <div className="field-label">最近的梦境</div>
                {selectedNode.recentDreams.length > 0 ? (
                  <div className="graph-dream-links">
                    {selectedNode.recentDreams.map((dream) => (
                      <Link href={`/dreams/${dream.id}`} key={dream.id}>
                        {dream.title}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="helper-text">暂无包含此元素的梦境。</p>
                )}
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
