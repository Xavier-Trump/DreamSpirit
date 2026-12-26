export async function pollJob(jobId: string, signal?: AbortSignal) {
  const deadline = Date.now() + 120_000;
  const timeout = "还没有收到结果。请稍后刷新查看，或检查后台任务服务是否已启动。";
  while (Date.now() < deadline) {
    const remaining = AbortSignal.timeout(Math.max(0, deadline - Date.now()));
    const response = await fetch("/api/jobs/" + jobId, {
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, remaining]) : remaining
    }).catch(() => {
      throw new Error(remaining.aborted ? timeout : "连接中断，请刷新页面查看结果。");
    });
    if (!response.ok) throw new Error("无法查询进度，请刷新页面重试。");
    const result = await response.json();
    if (result.status === "failed") throw new Error("任务执行失败，请检查服务设置后重试。");
    if (result.status === "succeeded") return result;
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  throw new Error(timeout);
}
