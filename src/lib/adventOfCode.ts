import fs from "fs";
import path from "path";
import matter from "gray-matter";

// Solutions live at src/content/advent-of-code/<year>/<slug>.mdx
const contentDir = path.join(process.cwd(), "src/content/advent-of-code");

export type Solution = {
  year: string;
  slug: string;
  title: string;
  day: number;
  puzzleUrl: string;
  language?: string;
  publishedAt: Date;
  content: string;
};

// gray-matter reads `2026-12-01` as UTC midnight, which formats as the
// previous day west of UTC. Keep the calendar date in the local timezone.
function asLocalDate(value: Date | string): Date {
  const d = new Date(value);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function getSolutions(): Solution[] {
  if (!fs.existsSync(contentDir)) return [];

  return fs
    .readdirSync(contentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name: year }) =>
      fs
        .readdirSync(path.join(contentDir, year))
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => {
          const raw = fs.readFileSync(path.join(contentDir, year, file), "utf8");
          const { data, content } = matter(raw);
          return {
            year,
            slug: file.replace(/\.mdx$/, ""),
            title: data.title,
            day: data.day,
            puzzleUrl: data.puzzleUrl,
            language: data.language,
            publishedAt: asLocalDate(data.publishedAt),
            content,
          };
        }),
    );
}

// Years newest first; days within a year in puzzle order.
export function getSolutionsByYear(): [string, Solution[]][] {
  const byYear = new Map<string, Solution[]>();
  for (const solution of getSolutions()) {
    byYear.set(solution.year, [...(byYear.get(solution.year) ?? []), solution]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, solutions]) => [year, solutions.sort((a, b) => a.day - b.day)]);
}

export function getSolution(year: string, slug: string): Solution | undefined {
  return getSolutions().find((s) => s.year === year && s.slug === slug);
}
