// 独立服务端示例，不向当前静态站点发布，也不在当前教学流程调用。
export async function completeLessonModel(runtimeServices, messages, options = {}) {
  const result = await runtimeServices.chatCompletion({
    messages,
    maxTokens: options.maxTokens,
    timeoutMs: options.timeoutMs,
    signal: options.signal
  });
  return result.content;
}
