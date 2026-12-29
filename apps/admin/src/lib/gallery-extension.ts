import { Node } from "@tiptap/core";

export type GalleryImage = { src: string; alt: string };

export const normalizeGalleryImages = (value: unknown): GalleryImage[] => {
  if (!Array.isArray(value)) return [];
  const images: GalleryImage[] = [];
  for (const entry of value) {
    if (typeof entry === "string") {
      if (entry) images.push({ src: entry, alt: "" });
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as { src?: unknown; alt?: unknown };
    if (typeof candidate.src !== "string" || !candidate.src) continue;
    images.push({
      src: candidate.src,
      alt: typeof candidate.alt === "string" ? candidate.alt : "",
    });
  }
  return images;
};

const imagesFromElement = (element: Element): GalleryImage[] => {
  const raw = element.getAttribute("data-images");
  if (raw) {
    try {
      return normalizeGalleryImages(JSON.parse(raw));
    } catch {
      return [];
    }
  }
  return Array.from(element.querySelectorAll("img"))
    .map((img) => ({
      src: img.getAttribute("src") ?? "",
      alt: img.getAttribute("alt") ?? "",
    }))
    .filter((image) => image.src !== "");
};

export const Gallery = Node.create({
  name: "gallery",
  group: "block",
  atom: true,
  draggable: false,
  selectable: true,

  addAttributes() {
    return {
      images: {
        default: [] as GalleryImage[],
        parseHTML: (element) => imagesFromElement(element),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },

  renderHTML({ node }) {
    const images = normalizeGalleryImages(node.attrs.images);
    return [
      "div",
      {
        "data-gallery": "",
        "data-images": JSON.stringify(images),
        class: "post-gallery",
      },
      ...images.map((image) => [
        "img",
        { src: image.src, alt: image.alt, loading: "lazy" },
      ]),
    ];
  },
});
