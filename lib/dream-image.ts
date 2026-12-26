export const demoDreamImageUrls = {
  漂浮城市与会说话的鲸: "/brand/night-whale.png",
  考试大厅里没有门: "/brand/dream-exam.png",
  雨夜追逐与断桥: "/brand/dream-bridge.png",
  会呼吸的图书馆: "/brand/dream-library.png"
} as const;

const legacyDemoImageUrls = new Set(["/brand/tg-image.png", "/brand/bg-image.png"]);

export function getDreamImage(dream: {
  title: string;
  assets: Array<{
    type: string;
    status: string;
    url: string;
    createdAt: Date;
  }>;
}): string | null {
  let newestImageUrl: string | null = null;
  let newestImageTimestamp = Number.NEGATIVE_INFINITY;

  for (const asset of dream.assets) {
    if (asset.type !== "IMAGE" || asset.status !== "READY") {
      continue;
    }

    const assetTimestamp = asset.createdAt.getTime();

    if (newestImageUrl === null || assetTimestamp > newestImageTimestamp) {
      newestImageUrl = asset.url;
      newestImageTimestamp = assetTimestamp;
    }
  }

  if (newestImageUrl === null) {
    return null;
  }

  if (legacyDemoImageUrls.has(newestImageUrl)) {
    const demoImageUrl = Object.hasOwn(demoDreamImageUrls, dream.title)
      ? demoDreamImageUrls[dream.title as keyof typeof demoDreamImageUrls]
      : undefined;

    return demoImageUrl ?? newestImageUrl;
  }

  return newestImageUrl;
}
