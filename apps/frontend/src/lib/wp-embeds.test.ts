// A YouTube `core/embed` in a page rendered from its blocks: the saved HTML
// holds only the URL, so the frontend adds WordPress's oEmbed iframe and the
// consent gate turns it into a YouTube placeholder (CONSENT-1 CN-R13).
import { expect, test } from "vite-plus/test";
import { gatedNomiaContent } from "./consent";
import { youtubeEmbedHtml } from "./wp-embeds";
import type { WpParsedBlock } from "./wp-blocks";

// What Gutenberg saves for a pasted YouTube URL.
const saved = (url: string, caption = "") =>
  '<figure class="wp-block-embed is-type-video is-provider-youtube wp-block-embed-youtube wp-embed-aspect-16-9 wp-has-aspect-ratio"><div class="wp-block-embed__wrapper">\n' +
  `${url}\n</div>${caption ? `<figcaption class="wp-element-caption">${caption}</figcaption>` : ""}</figure>`;

const embed = (url: string, caption = ""): WpParsedBlock => ({
  blockName: "core/embed",
  attrs: { url, type: "video", providerNameSlug: "youtube", responsive: true },
  innerBlocks: [],
  innerHTML: saved(url, caption),
  innerContent: [saved(url, caption)],
});

const gate = (blocks: WpParsedBlock[]) =>
  gatedNomiaContent({ blocks, pageBackgroundColor: null, thematicColors: [] }, "pt").blocks;

test("a saved YouTube URL becomes WordPress's oEmbed iframe, titled by its caption", () => {
  const html = youtubeEmbedHtml(
    saved("https://youtu.be/D2lGFgiRxP8", "Da <em>Floresta</em>"),
    "https://youtu.be/D2lGFgiRxP8",
  );

  expect(html).toContain(
    '<div class="wp-block-embed__wrapper"><iframe title="Da Floresta" width="560" height="315"',
  );
  expect(html).toContain('src="https://www.youtube.com/embed/D2lGFgiRxP8?feature=oembed"');
  expect(html).not.toContain("youtu.be");
  expect(html).toContain(
    '<figcaption class="wp-element-caption">Da <em>Floresta</em></figcaption>',
  );
});

test("watch URLs are recognized; any other URL is left as saved", () => {
  const watch = "https://www.youtube.com/watch?v=D2lGFgiRxP8";
  expect(youtubeEmbedHtml(saved(watch), watch)).toContain("youtube.com/embed/D2lGFgiRxP8");

  const vimeo = "https://vimeo.com/76979871";
  expect(youtubeEmbedHtml(saved(vimeo), vimeo)).toBe(saved(vimeo));
  expect(youtubeEmbedHtml(saved(vimeo), undefined)).toBe(saved(vimeo));
});

test("a YouTube embed block is served as a consent placeholder, never a live iframe", () => {
  const [block] = gate([embed("https://youtu.be/D2lGFgiRxP8")]);
  const html = block!.innerHTML;

  expect(html).toContain('data-gq-consent-embed="youtube"');
  expect(html).toContain("youtube.com/embed/D2lGFgiRxP8");
  expect(html).not.toMatch(/<iframe/);
  expect(block!.innerContent).toEqual([html]);
});

test("embeds nested in other blocks are gated too", () => {
  const group: WpParsedBlock = {
    blockName: "core/group",
    attrs: {},
    innerBlocks: [embed("https://youtu.be/D2lGFgiRxP8")],
    innerHTML: '<div class="wp-block-group"></div>',
    innerContent: ['<div class="wp-block-group">', null, "</div>"],
  };

  expect(gate([group])[0]!.innerBlocks[0]!.innerHTML).toContain('data-gq-consent-embed="youtube"');
});
