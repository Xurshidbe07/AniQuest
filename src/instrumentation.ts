/**
 * Next.js instrumentation hook: server xatolarini kuzatuv tizimiga (Sentry) yuboradi.
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation
 */
export async function register(): Promise<void> {
  // Maxsus tayyorgarlik talab qilinmaydi; monitoring lazy tarzda ishlaydi.
}

export async function onRequestError(
  error: unknown,
  request: { path?: string; method?: string },
  context?: {
    routerKind?: string;
    routePath?: string;
    routeType?: string;
    renderSource?: string;
    revalidateReason?: string | null;
  },
): Promise<void> {
  try {
    const { captureException } = await import("@/lib/monitoring");
    await captureException(error, {
      path: request.path,
      method: request.method,
      routerKind: context?.routerKind,
      routePath: context?.routePath,
      routeType: context?.routeType,
      renderSource: context?.renderSource,
    });
  } catch {
    // Monitoring xatosi asosiy javobga ta’sir qilmasligi kerak.
  }
}
