import { describe, expect, it } from "vitest";
import { base64UrlToUint8Array, shouldShowPushPrompt } from "./pushNotifications";

describe("push notification helpers", () => {
  it("decodes a base64url VAPID key without padding", () => {
    expect(Array.from(base64UrlToUint8Array("AQIDBA"))).toEqual([1, 2, 3, 4]);
  });

  it("shows the permission prompt only for a fresh default permission", () => {
    expect(shouldShowPushPrompt("default", false, false)).toBe(true);
    expect(shouldShowPushPrompt("granted", false, false)).toBe(false);
    expect(shouldShowPushPrompt("default", true, false)).toBe(false);
    expect(shouldShowPushPrompt("default", false, true)).toBe(false);
  });
});
