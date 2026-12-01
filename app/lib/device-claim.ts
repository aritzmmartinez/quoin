import { data, type MiddlewareFunction } from "react-router";

export const DEVICE_UNCLAIMED = "device-unclaimed";

export function isDeviceUnclaimed(error: unknown): boolean {
  const payload = (error as { data?: { code?: unknown } } | null | undefined)
    ?.data;
  return payload?.code === DEVICE_UNCLAIMED;
}

export function claimGate<T>(claim: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () => {
    pending ??= claim().catch((error: unknown) => {
      pending = null;
      throw error;
    });
    return pending;
  };
}

export function claimGuard(
  claimed: () => Promise<unknown>,
  report: (error: unknown) => void,
): MiddlewareFunction<Response> {
  return async (_args, next) => {
    try {
      await claimed();
    } catch (error) {
      report(error);
      throw data({ code: DEVICE_UNCLAIMED }, { status: 503 });
    }
    return next();
  };
}
