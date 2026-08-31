import { describe, expect, it } from "vitest";

describe("Web Push configuration", () => {
  it("loads a valid VAPID configuration from environment variables", () => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    expect(publicKey).toBeTruthy();
    expect(privateKey).toBeTruthy();
    expect(subject).toBeTruthy();
    expect(publicKey).toMatch(/^[A-Za-z0-9_-]{80,}$/);
    expect(privateKey).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(subject).toMatch(/^https:\/\//);
  });
});
