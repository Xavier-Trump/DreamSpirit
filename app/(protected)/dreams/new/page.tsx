import { redirect } from "next/navigation";

import { DreamForm } from "@/components/dream-form";
import { hasUsableAiConfig } from "@/lib/ai-config";
import { getReadOnlyMessage, getViewer } from "@/lib/demo";
import { getUserEmotionOptions } from "@/lib/dream-preferences";

export default async function NewDreamPage() {
  const viewer = await getViewer();

  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const [emotionOptions, aiConfigured] = await Promise.all([
    getUserEmotionOptions(viewer.id),
    hasUsableAiConfig(viewer.id)
  ]);

  return (
    <DreamForm
      emotionOptions={emotionOptions}
      mode="create"
      aiConfigured={aiConfigured}
      readOnly={!viewer.canWrite}
      readOnlyMessage={!viewer.canWrite ? getReadOnlyMessage("创建和保存梦境") : undefined}
    />
  );
}
