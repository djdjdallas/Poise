import Link from "next/link";
import { Container } from "@/components/layout";
import OpenerBuilder from "@/components/tools/OpenerBuilder";

export const metadata = {
  title: "Free Feeld Opener Generator",
  description:
    "Describe a match's profile and get three first messages written for it. Free, no account, no app download. Built for Feeld and ENM dating.",
};

export default function OpenerGeneratorPage() {
  return (
    <Container>
      <div className="mx-auto max-w-2xl py-12 md:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white md:text-5xl">
          Feeld opener generator
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
          Describe their profile and get three first messages that show you actually read it.
        </p>
        <OpenerBuilder placement="tool-page" title="Write my opener" />
        <p className="text-base text-zinc-600 dark:text-zinc-400">
          Prefer to write it yourself? Read our{" "}
          <Link className="text-purple-700 underline dark:text-purple-400" href="/feeld-guide/feeld-openers">
            guide to Feeld openers
          </Link>{" "}
          or try the{" "}
          <Link className="text-purple-700 underline dark:text-purple-400" href="/tools/bio-generator">
            bio generator
          </Link>
          .
        </p>
      </div>
    </Container>
  );
}
