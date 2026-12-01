import { contentImageUrl } from "@/services/contentApi";

const legacyTeamImages = import.meta.glob<string>("../assets/about-us/*", {
  eager: true,
  query: "?url",
  import: "default",
});

export function managementTeamImageUrl(image: string) {
  if (image.startsWith("legacy:")) {
    const filename = image.slice("legacy:".length);
    return legacyTeamImages[`../assets/about-us/${filename}`] || "";
  }

  if (image.startsWith("/") && !image.startsWith("/uploads/")) {
    return image;
  }

  return contentImageUrl(image);
}
