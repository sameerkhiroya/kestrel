/** Asset pointers remain unchanged on Lovable; Pages serves the exported originals. */
export function hostedImageURL(asset: { url: string; original_filename: string }): string {
  return import.meta.env["VITE_GITHUB_PAGES"] === "true"
    ? `${import.meta.env.BASE_URL}hotel-images/${asset.original_filename}`
    : asset.url;
}

/** Where the Lovable-hosted copy of Kes's server route lives; a static copy calls it cross-origin. */
export const KES_HOSTED_ENDPOINT = "https://kestrel-stayside-assistant.lov.pendozers.ai/api/chat";

/** Same-origin on Lovable; a static build calls the hosted route, or VITE_KES_API_URL when set. */
export function kesEndpoint(): string {
  const override = import.meta.env["VITE_KES_API_URL"];
  if (typeof override === "string" && override) return override;
  return import.meta.env["VITE_GITHUB_PAGES"] === "true" ? KES_HOSTED_ENDPOINT : "/api/chat";
}
