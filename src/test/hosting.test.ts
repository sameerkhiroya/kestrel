import { afterEach, describe, expect, it, vi } from "vitest";
import { KES_HOSTED_ENDPOINT, hostedImageURL, kesEndpoint } from "@/lib/hosting";
import { allowedChatOrigin } from "@/lib/kes";

afterEach(() => vi.unstubAllEnvs());

const asset = { url: "/__l5e/assets-v1/example/room.jpg", original_filename: "room.jpg" };

describe("Hosting asset paths", () => {
  it("keeps Lovable asset paths unchanged", () => {
    vi.stubEnv("VITE_GITHUB_PAGES", "false");
    expect(hostedImageURL(asset)).toBe(asset.url);
  });

  it("serves exported originals below the Pages sub-path", () => {
    vi.stubEnv("VITE_GITHUB_PAGES", "true");
    vi.stubEnv("BASE_URL", "/kestrel-stays/");
    expect(hostedImageURL(asset)).toBe("/kestrel-stays/hotel-images/room.jpg");
  });
});

describe("Kes endpoint", () => {
  it("stays same-origin on Lovable", () => {
    vi.stubEnv("VITE_GITHUB_PAGES", "false");
    vi.stubEnv("VITE_KES_API_URL", "");
    expect(kesEndpoint()).toBe("/api/chat");
  });

  it("calls the hosted route from a static build", () => {
    vi.stubEnv("VITE_GITHUB_PAGES", "true");
    vi.stubEnv("VITE_KES_API_URL", "");
    expect(kesEndpoint()).toBe(KES_HOSTED_ENDPOINT);
  });

  it("only lets known static hosts read replies cross-origin", () => {
    expect(allowedChatOrigin("https://someone.github.io")).toBe("https://someone.github.io");
    expect(allowedChatOrigin("https://evil.example")).toBeNull();
    expect(allowedChatOrigin("https://github.io.evil.example")).toBeNull();
    expect(allowedChatOrigin("https://my.host", "https://my.host")).toBe("https://my.host");
    expect(allowedChatOrigin(null)).toBeNull();
  });
});
