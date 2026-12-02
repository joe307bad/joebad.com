import Image from "next/image";
import { Main } from "@/components/Main";
import { SectionHeading } from "@/components/SectionHeading";
import { format } from "date-fns";
import { getSolutionsByYear } from "@/lib/adventOfCode";
import "../page.css";

const title = "Advent of Code solutions by Joe Badaczewski";
const description =
  "My solutions to the Advent of Code puzzles, organized by year";

export const metadata = {
  title,
  description,
  keywords: "Advent of Code, Joe Badaczewski, F#, puzzle solutions",
  alternates: {
    canonical: "https://joebad.com/advent-of-code",
  },
  openGraph: {
    type: "website",
    title,
    description,
    url: "https://joebad.com/advent-of-code",
    siteName: "joebad.com",
    images: [
      {
        url: "https://joebad.com/joe.png",
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [
      {
        url: "https://joebad.com/joe.png",
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
    creator: "@joe307bad",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AdventOfCodePage() {
  const years = getSolutionsByYear();

  return (
    <Main
      title="  Welcome, my name is Joe Badaczewski"
      isPage
      activePage="advent-of-code"
    >
      <SectionHeading>
        advent of code{" "}
        <Image
          src="/santa.svg"
          alt=""
          width={20}
          height={20}
          unoptimized
          className="inline-block align-text-bottom"
        />
      </SectionHeading>
      <div className="flex flex-col gap-6">
        {years.map(([year, solutions]) => (
          <section key={year}>
            <h3 className="pb-2">{year}</h3>
            {solutions.map((solution) => (
              <div
                key={solution.slug}
                className="flex md:gap-8 gap-2 font-mono pb-2"
              >
                <div className="whitespace-nowrap">
                  <p>
                    <b>Day {String(solution.day).padStart(2, "0")}.</b>
                  </p>
                </div>
                <div className="whitespace-nowrap">
                  <p>{format(solution.publishedAt, "yyyy-MM-dd")}</p>
                </div>
                <div className="truncate">
                  <a href={`/advent-of-code/${year}/${solution.slug}`}>
                    {solution.title}
                  </a>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </Main>
  );
}
