import { Node } from "@tiptap/core";

export const Gallery = Node.create({
  name: "gallery",
  group: "block",
  atom: true,
  draggable: false,
  selectable: true,

  addAttributes() {
    return {
      images: {
        default: [] as string[],
        parseHTML: (element) => {
          try {
            const value = element.getAttribute("data-images");
            return value ? (JSON.parse(value) as string[]) : [];
          } catch {
            return [];
          }
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },

  renderHTML({ node }) {
    const images = (node.attrs.images as string[] | undefined) ?? [];
    return [
      "div",
      {
        "data-gallery": "",
        "data-images": JSON.stringify(images),
        class: "post-gallery",
      },
      ...images.map((src) => ["img", { src, alt: "", loading: "lazy" }]),
    ];
  },
});
