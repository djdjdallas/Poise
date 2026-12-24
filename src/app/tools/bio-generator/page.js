import Link from "next/link";
import { Container } from "@/components/layout";
import BioBuilder from "@/components/tools/BioBuilder";

export const metadata = {
  title: "Free Feeld Bio Generator for Singles & Couples",
  description:
    "Get a Feeld bio written from your own details. Free, no account, no app download. Works for singles, couples, ENM and poly profiles.",
};

export default function BioGeneratorPage() {
  return (
    <Container>
      <div className="mx-auto max-w-2xl py-12 md:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white md:text-5xl">
          Feeld bio generator
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
          Give it a few real details and get a bio that sounds like you, whether you&apos;re single, poly or dating as a couple.
        </p>
        <BioBuilder placement="tool-page" title="Write my bio" />
        <p className="text-base text-zinc-600 dark:text-zinc-400">
          Prefer to write it yourself? Read our{" "}
          <Link className="text-purple-700 underline dark:text-purple-400" href="/feeld-guide/feeld-bio-examples">
            Feeld bio examples
          </Link>{" "}
          or try the{" "}
          <Link className="text-purple-700 underline dark:text-purple-400" href="/tools/opener-generator">
            opener generator
          </Link>
          .
        </p>
      </div>
    </Container>
  );
}
