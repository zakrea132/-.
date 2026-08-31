export function base64UrlToUint8Array(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + padding);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

export function shouldShowPushPrompt(permission: NotificationPermission, hasSubscription: boolean, dismissed: boolean) {
  return permission === "default" && !hasSubscription && !dismissed;
}
