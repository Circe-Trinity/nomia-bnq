// `core/embed` in a page rendered from its blocks. The block saves only its
// URL (`<div class="wp-block-embed__wrapper">URL</div>`); WordPress adds the
// oEmbed iframe when it renders the content, which pages served as WordPress
// rendered them already carry. Pages rendered from their parsed blocks get the
// same iframe here, before the consent gate (src/lib/consent.ts) turns it into
// a YouTube placeholder: both paths end in the same consent markup.
import { escapeHtml, youtubeVideoId } from "@getquick/content";
import type { WpParsedBlock } from "./wp-blocks";

export const CORE_EMBED = "core/embed";

const WRAPPER = /(<div class="wp-block-embed__wrapper">)\s*([^<]*?)\s*(<\/div>)/;
const CAPTION = /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/;

/** The iframe WordPress's YouTube oEmbed returns, at its 16:9 size. */
function youtubeIframe(id: string, title: string): string {
  return (
    `<iframe title="${escapeHtml(title)}" width="560" height="315" ` +
    `src="https://www.youtube.com/embed/${id}?feature=oembed" ` +
    'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
    'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
  );
}

function captionText(html: string): string {
  return (CAPTION.exec(html)?.[1] ?? "").replace(/<[^>]*>/g, "").trim();
}

/** A saved embed's HTML with its YouTube URL replaced by the oEmbed iframe; anything else as saved. */
export function youtubeEmbedHtml(html: string, url: unknown): string {
  const id = typeof url === "string" ? youtubeVideoId(url) : "";
  if (!id || !WRAPPER.test(html)) return html;
  const title = captionText(html) || "YouTube";
  return html.replace(
    WRAPPER,
    (_, open: string, _url: string, close: string) => `${open}${youtubeIframe(id, title)}${close}`,
  );
}

/** The block with a YouTube `core/embed`'s iframe in its saved HTML; other blocks unchanged. */
export function withYoutubeEmbed(block: WpParsedBlock): WpParsedBlock {
  if (block.blockName !== CORE_EMBED) return block;
  const url = block.attrs?.url;
  return {
    ...block,
    innerHTML: youtubeEmbedHtml(block.innerHTML ?? "", url),
    innerContent: (block.innerContent ?? []).map((piece) =>
      typeof piece === "string" ? youtubeEmbedHtml(piece, url) : piece,
    ),
  };
}
