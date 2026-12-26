export const DEFAULT_EMOTION_OPTIONS = ["愉快", "恐怖", "奇幻", "混乱", "悲伤", "兴奋", "平静", "神秘"];

export const DEFAULT_DREAM_THEME_RULES = [
  { key: "flying", label: "飞行", keywords: ["飞", "漂浮", "天空", "翅膀"] },
  { key: "falling", label: "坠落", keywords: ["坠落", "掉下去", "悬崖", "下沉"] },
  { key: "chasing", label: "追逐", keywords: ["追", "逃跑", "被追赶", "追逐"] },
  { key: "exam", label: "考试", keywords: ["考试", "试卷", "教室", "迟到"] },
  { key: "maze", label: "迷路", keywords: ["迷路", "找不到", "地图", "出口"] },
  { key: "water", label: "水域", keywords: ["海", "河", "湖", "水"] },
  { key: "transport", label: "交通", keywords: ["列车", "汽车", "飞机", "船"] }
];

export const EMOTION_OPTIONS = DEFAULT_EMOTION_OPTIONS;
export const DREAM_THEME_BENCHMARKS = DEFAULT_DREAM_THEME_RULES;

export const DREAM_STATUS_LABELS = {
  ACTIVE: "已记录",
  ARCHIVED: "已归档",
  DRAFT: "草稿",
  DELETED: "已删除"
};

const elementTypes: Record<string, string> = {
  character: "人物",
  location: "地点",
  object: "物品",
  action: "动作",
  weather: "天气",
  state: "状态"
};

export function elementTypeLabel(type: string) {
  return Object.hasOwn(elementTypes, type) ? elementTypes[type] : type;
}
