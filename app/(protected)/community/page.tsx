import { redirect } from "next/navigation";

import { CommunityUniverseBuilder } from "@/components/community-universe-builder";
import { getReadOnlyMessage, getViewer } from "@/lib/demo";
import { hasUsableAiConfig } from "@/lib/ai-config";
import { getApprovedSharedDreams, getRecentUniverseStories } from "@/lib/community";
import { formatDateTime } from "@/lib/utils";

export default async function CommunityPage() {
  const viewer = await getViewer();
  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const [sharedDreams, universeStories, aiConfigured] = await Promise.all([
    getApprovedSharedDreams(),
    getRecentUniverseStories(),
    hasUsableAiConfig(viewer.id)
  ]);

  const recentStories = universeStories.map((story) => ({
    id: story.id,
    story: story.story,
    date: story.generatedAt ? formatDateTime(story.generatedAt) : "日期未记录",
    sources: [...story.sources]
      .sort((left, right) => left.orderIndex - right.orderIndex)
      .map((source) => source.sharedDream.title)
  }));
  const latestStory = recentStories[0] ?? null;

  return (
    <div className="community-page stack-lg">
      <header className="stack-sm community-header">
        <h1 className="section-title">共享梦境</h1>
        <p className="muted-text">浏览审核通过的匿名梦境，把不同人的梦串成一篇故事。</p>
      </header>

      <CommunityUniverseBuilder
        aiConfigured={aiConfigured}
        dreams={sharedDreams.map((dream) => ({
          id: dream.id,
          title: dream.title,
          excerpt: dream.excerpt,
          contentPublic: dream.contentPublic,
          emotions: dream.emotions,
          themes: dream.themes
        }))}
        readOnly={!viewer.canWrite}
        readOnlyMessage={!viewer.canWrite ? getReadOnlyMessage("生成公共梦境宇宙") : undefined}
      >
        <section className="app-panel stack-md community-latest-story" aria-labelledby="community-latest-story-title">
          <h2 className="panel-title" id="community-latest-story-title">最近的宇宙故事</h2>
          {latestStory ? (
            <article className="stack-sm">
              <p className="helper-text">{latestStory.date}</p>
              <p className="muted-text">{latestStory.story}</p>
              <p className="helper-text">来源梦境：{latestStory.sources.join("、")}</p>
            </article>
          ) : (
            <p className="helper-text">还没有公共宇宙故事，选择 3-5 条公开梦境即可生成第一篇。</p>
          )}
          {recentStories.slice(1).map((story) => (
            <details key={story.id}>
              <summary className="helper-text">{story.date}</summary>
              <p className="muted-text">{story.story}</p>
              <p className="helper-text">来源梦境：{story.sources.join("、")}</p>
            </details>
          ))}
        </section>
      </CommunityUniverseBuilder>
    </div>
  );
}
