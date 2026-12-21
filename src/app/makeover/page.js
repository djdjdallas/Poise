import { Container } from "@/components/layout";
import Makeover from "@/components/tools/Makeover";

export const metadata = {
  title: "Your Profile Makeover",
  robots: { index: false },
  // The URL can briefly hold a Checkout session id. Don't pass it to other sites.
  referrer: "no-referrer",
};

export default async function MakeoverPage({ searchParams }) {
  const { session_id: sessionId } = await searchParams;
  return (
    <Container>
      <div className="mx-auto max-w-2xl py-12 md:py-16">
        <h1 className="mb-8 text-3xl font-bold text-zinc-900 dark:text-white md:text-4xl">
          Your profile makeover
        </h1>
        <Makeover initialSessionId={typeof sessionId === "string" ? sessionId : null} />
      </div>
    </Container>
  );
}
