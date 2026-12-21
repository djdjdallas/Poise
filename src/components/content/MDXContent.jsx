import Markdown from "react-markdown";
import AffiliateCard from "./AffiliateCard";
import BioBuilder from "@/components/tools/BioBuilder";
import OpenerBuilder from "@/components/tools/OpenerBuilder";

const PROSE_CLASSES = `prose prose-lg prose-zinc dark:prose-invert max-w-none
      prose-headings:font-semibold prose-headings:tracking-tight
      prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
      prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
      prose-h4:text-lg prose-h4:mt-6 prose-h4:mb-2
      prose-p:text-zinc-600 prose-p:dark:text-zinc-400 prose-p:leading-relaxed prose-p:mb-4
      prose-a:text-purple-600 prose-a:dark:text-purple-400 prose-a:underline prose-a:underline-offset-2 hover:prose-a:text-purple-700
      prose-strong:text-zinc-900 prose-strong:dark:text-zinc-100 prose-strong:font-semibold
      prose-ul:my-4 prose-ul:list-disc prose-ul:pl-6
      prose-ol:my-4 prose-ol:list-decimal prose-ol:pl-6
      prose-li:text-zinc-600 prose-li:dark:text-zinc-400 prose-li:mb-2 prose-li:leading-relaxed
      prose-blockquote:border-l-4 prose-blockquote:border-purple-500 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-zinc-600 prose-blockquote:dark:text-zinc-400
      prose-code:bg-zinc-100 prose-code:dark:bg-zinc-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono
      prose-pre:bg-zinc-900 prose-pre:dark:bg-zinc-950 prose-pre:rounded-xl prose-pre:p-4
      prose-hr:border-zinc-200 prose-hr:dark:border-zinc-800 prose-hr:my-8
    `;

const EMBEDS = { AffiliateCard, BioBuilder, OpenerBuilder };
// Matches self-closing <AffiliateCard ... /> style blocks in the raw article source.
const EMBED_RE = /<(AffiliateCard|BioBuilder|OpenerBuilder)\b([\s\S]*?)\/>/g;
// Matches key="value" props (values never contain double quotes).
const PROP_RE = /(\w+)="([^"]*)"/g;

function parseProps(attrString) {
  const props = {};
  for (const match of attrString.matchAll(PROP_RE)) {
    props[match[1]] = match[2];
  }
  return props;
}

/**
 * Split raw markdown into alternating markdown chunks and embedded components.
 *
 * Articles are rendered with react-markdown (not compiled MDX), which drops
 * unknown JSX. So we lift the blocks named in EMBEDS out of the source
 * here and render them as real components between the markdown chunks.
 */
function splitContent(content) {
  const segments = [];
  let lastIndex = 0;
  for (const match of content.matchAll(EMBED_RE)) {
    if (match.index > lastIndex) {
      segments.push({ type: "markdown", value: content.slice(lastIndex, match.index) });
    }
    segments.push({ type: "embed", Component: EMBEDS[match[1]], props: parseProps(match[2]) });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    segments.push({ type: "markdown", value: content.slice(lastIndex) });
  }
  return segments;
}

export function MDXContent({ content }) {
  const segments = splitContent(content || "");

  return (
    <div className={PROSE_CLASSES}>
      {segments.map((segment, index) =>
        segment.type === "embed" ? (
          <segment.Component key={index} {...segment.props} />
        ) : (
          <Markdown key={index}>{segment.value}</Markdown>
        )
      )}
    </div>
  );
}
