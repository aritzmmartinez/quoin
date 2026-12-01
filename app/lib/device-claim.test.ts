import { describe, expect, it, vi } from "vitest";

import { claimGate, claimGuard, isDeviceUnclaimed } from "./device-claim";

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const args = {} as Parameters<ReturnType<typeof claimGuard>>[0];

describe("claimGate", () => {
  it("claims once for every caller while it runs and after it succeeds", async () => {
    const claim = vi.fn(async () => "pc-a");
    const claimed = claimGate(claim);

    await Promise.all([claimed(), claimed()]);
    await claimed();

    expect(claim).toHaveBeenCalledOnce();
  });

  it("claims again after a failure", async () => {
    const claim = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("locked"))
      .mockResolvedValueOnce("pc-a");
    const claimed = claimGate(claim);

    await expect(claimed()).rejects.toThrow("locked");
    await expect(claimed()).resolves.toBe("pc-a");
    expect(claim).toHaveBeenCalledTimes(2);
  });
});

describe("claimGuard", () => {
  it("holds a request until the claim has finished", async () => {
    const claim = deferred<string>();
    const next = vi.fn(async () => new Response("ok"));
    const guard = claimGuard(() => claim.promise, vi.fn());

    const answered = guard(args, next);
    await Promise.resolve();
    expect(next).not.toHaveBeenCalled();

    claim.resolve("pc-a");
    await answered;
    expect(next).toHaveBeenCalledOnce();
  });

  it("refuses a request with a code when the claim fails, and reports why", async () => {
    const failure = new Error("disk full");
    const report = vi.fn();
    const next = vi.fn(async () => new Response("ok"));
    const guard = claimGuard(() => Promise.reject(failure), report);

    const refused: unknown = await Promise.resolve(guard(args, next)).catch(
      (error: unknown) => error,
    );

    expect(next).not.toHaveBeenCalled();
    expect(report).toHaveBeenCalledWith(failure);
    expect(isDeviceUnclaimed(refused)).toBe(true);
    expect(refused).toMatchObject({ init: { status: 503 } });
  });
});
