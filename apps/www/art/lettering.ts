import { fileURLToPath } from "node:url";
import { openSync } from "fontkit";
import { group, path } from "./ink.ts";

// The book spines and the pinned dates share the exact font used in HTML.
// Outlines keep platform font substitution out of the rasterisation step.
const font = openSync(
  fileURLToPath(new URL("../src/allo.woff2", import.meta.url))
);
if (!("layout" in font)) {
  throw new Error("Expected one Allo typeface");
}
const allo = font.getVariation({ wght: 690 });

export function title(
  text: string,
  color: string,
  width: number,
  height: number
) {
  const { glyphs, positions, bbox } = allo.layout(text);
  let cursor = 0;
  const outline = glyphs
    .map((glyph, i) => {
      const at = positions[i];
      if (!(at && glyph.id)) {
        throw new Error(`Missing Allo glyph in ${text}`);
      }
      const translated = group(
        `translate(${cursor + at.xOffset} ${at.yOffset})`,
        path(glyph.path.toSVG(), color)
      );
      cursor += at.xAdvance;
      return translated;
    })
    .join("");
  return group(
    `scale(${width / bbox.width} ${-height / bbox.height}) translate(${-bbox.minX} ${-bbox.maxY})`,
    outline
  );
}
