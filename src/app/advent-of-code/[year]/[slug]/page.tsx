import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { format } from "date-fns";
import Link from "next/link";
import { Main } from "@/components/Main";
import { SectionHeading } from "@/components/SectionHeading";
import { ScrollToHash } from "@/components/ScrollToHash";
import { getSolution, getSolutions } from "@/lib/adventOfCode";
import { mdxOptions } from "@/lib/mdxOptions";
import "katex/dist/katex.min.css";
import "../../../page.css";

type Params = Promise<{ year: string; slug: string }>;

export function generateStaticParams() {
  return getSolutions().map(({ year, slug }) => ({ year, slug }));
}

export async function generateMetadata({ params }: { params: Params }) {
  const { year, slug } = await params;
  const solution = getSolution(year, slug);

  if (!solution) {
    return { title: "Solution Not Found" };
  }

  const title = `Advent of Code ${year} Day ${solution.day}: ${solution.title}`;
  const description = `Joe Badaczewski's solution to Advent of Code ${year} day ${solution.day}`;
  const url = `https://joebad.com/advent-of-code/${year}/${slug}`;

  return {
    title,
    description,
    authors: [{ name: "Joe Badaczewski" }],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: "joebad.com",
      locale: "en_US",
    },
    twitter: {
      card: "summary",
      title,
      description,
      creator: "@joe307bad",
    },
  };
}

export default async function SolutionPage({ params }: { params: Params }) {
  const { year, slug } = await params;
  const solution = getSolution(year, slug);

  if (!solution) {
    notFound();
  }

  return (
    <>
      <ScrollToHash />
      <Main title="  Advent of Code" isPage activePage="advent-of-code">
        <article>
          <div className="pb-20 flex gap-4 flex-col">
            <SectionHeading>
              advent of code {year} / day {solution.day}
            </SectionHeading>
            <h1 className="text-2xl font-bold font-mono">{solution.title}</h1>
            <p className="text-sm text-(--color-text) font-mono">
              Solved on{" "}
              <time dateTime={format(solution.publishedAt, "yyyy-MM-dd")}>
                {format(solution.publishedAt, "EEEE, MMMM dd, yyyy")}
              </time>
              {solution.language ? ` in ${solution.language}` : ""}
              {"  "}//{"  "}
              <a href={solution.puzzleUrl} target="_blank" rel="noreferrer">
                read the puzzle
              </a>
              {"  "}//{"  "}
              <Link href="/advent-of-code">all solutions</Link>
            </p>
            <div className="border-t-2 border-dotted border-(--color-primary-500) py-2 mt-4"></div>
            <MDXRemote source={solution.content} options={{ mdxOptions }} />
          </div>
        </article>
      </Main>
    </>
  );
}
