import remarkGfm from "remark-gfm";
import remarkSubSuper from "remark-supersub";
import remarkMath from "remark-math";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import rehypeShiki from "@shikijs/rehype";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import type { MDXRemoteProps } from "next-mdx-remote/rsc";

// Shared by blog posts and Advent of Code solutions.
export const mdxOptions: NonNullable<MDXRemoteProps["options"]>["mdxOptions"] = {
  remarkPlugins: [remarkGfm, remarkSubSuper, remarkMath],
  rehypePlugins: [
    rehypeSlug,
    rehypeKatex,
    [
      rehypeShiki,
      {
        themes: {
          light: "github-light-high-contrast",
          dark: "github-dark-high-contrast",
        },
        // Emit only CSS variables; page.css picks the theme.
        defaultColor: false,
        langs: ["fsharp", "bash", "sql"],
        // Other languages load when a post first uses them.
        lazy: true,
        fallbackLanguage: "text",
        defaultLanguage: "text",
        addLanguageClass: true,
      },
    ],
    [
      rehypeAutolinkHeadings,
      {
        behavior: "prepend",
        content: [{ type: "text", value: "# " }],
      },
    ],
  ],
};
