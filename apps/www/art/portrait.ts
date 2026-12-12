import type { faceRows } from "#www/src/state";
import { cowlick, hair, looseStrands, nape } from "./hair.ts";
import {
  clip,
  dot,
  fade,
  glow,
  gradient,
  group,
  ink,
  line,
  move,
  oval,
  paint,
  path,
  repeat,
} from "./ink.ts";

const cocoa = "#59292b";
const umber = "#9c452f";
const silhouette =
  "M63 113C71 64 132 51 191 61C237 68 277 96 283 149L273 207C271 244 261 272 235 294C211 315 180 336 156 339C132 342 118 328 98 307Q69 276 64 246L61 220L60 194Q56 150 63 113Z";

function ear() {
  return (
    path(
      "M255 208C264 179 289 178 297 199Q305 219 289 241C280 252 278 268 259 263Q247 260 247 249Z",
      "#da7548",
      ink,
      5
    ) +
    path(
      "M262 211C278 177 302 196 292 219C298 199 275 196 269 218Z",
      "#ffba6f"
    ) +
    path(
      "M259 230C278 228 284 210 281 204C293 218 278 234 274 242Q267 255 258 249Q265 234 259 230",
      "#a24839"
    ) +
    line(
      "M263 216Q268 198 282 201Q289 203 289 212M260 230Q278 222 274 212M270 231Q267 246 261 245",
      cocoa,
      2.5
    ) +
    line("M289 190Q312 205 287 239L277 255", "#ffcc75", 4)
  );
}

function cheeks() {
  return (
    glow("cheek", "#d8573b", 0.36) +
    oval(213, 227, 49, 28, paint("cheek")) +
    oval(83, 229, 30, 22, paint("cheek")) +
    fade(
      0.33,
      repeat(4, (i) => line(`M${191 + i * 6} 222l-4 8`, "#b64c3c", 1.5)) +
        repeat(4, (i) => line(`M${77 + i * 5} 223l-3 6`, "#b64c3c", 1.3))
    ) +
    fade(
      0.25,
      dot(198, 226, 1.1, cocoa) +
        dot(207, 234, 1.35, cocoa) +
        dot(96, 235, 1.2, cocoa) +
        dot(214, 223, 1, cocoa)
    ) +
    dot(234, 244, 1.2, "#7b372d") +
    dot(103, 277, 1.3, "#883834")
  );
}

function nose(turn: number) {
  if (turn) {
    // The tip of the nose describes a longer arc than the bridge.
    return group(
      turn > 0 ? "translate(4 0)" : "translate(288 0) scale(-1 1)",
      path(
        "M139 181Q146 205 130 224Q123 233 137 239Q148 247 157 238Q174 230 164 221Q148 206 146 186Z",
        "#e17b4b"
      ) +
        path(
          "M145 190Q147 207 140 226Q149 232 159 226Q150 216 145 190Z",
          "#ffd68a"
        ) +
        path(
          "M153 207Q158 218 164 222Q171 228 162 233L154 238Q165 236 170 231Q174 225 166 221Z",
          "#733333"
        ) +
        path("M128 233Q132 228 142 235Q134 232 129 236Z", cocoa) +
        dot(155, 225, 2.4, "#ffeda1")
    );
  }
  return (
    path(
      "M139 176Q150 185 144 205Q142 218 132 228Q127 235 136 238L143 244L165 239Q156 250 140 248L125 239Q120 235 125 227L132 211Q137 193 130 186Z",
      "#df794a"
    ) +
    path(
      "M145 192C148 218 143 221 138 227Q143 232 155 228Q149 224 145 192Z",
      "#ffd58a"
    ) +
    path(
      "M132 214Q125 225 124 231Q123 236 133 240L138 241Q140 243 136 243Q118 240 121 230Q125 219 132 214Z",
      "#7d3531"
    ) +
    path("M146 241Q155 233 163 239Q160 242 156 241Q152 240 146 241", cocoa) +
    dot(146, 229, 2, "#ffde9a")
  );
}

export function face() {
  return (
    gradient(
      "skin",
      [
        [0, "#cc6545"],
        [0.19, "#ed8d55"],
        [0.63, "#f7a460"],
        [1, "#ffcd76"],
      ],
      0.94,
      0.22
    ) +
    path(silhouette, paint("skin"), ink, 5.6) +
    clip(
      "skin-edge",
      path(silhouette, ink),
      path(
        "M22 131L111 114Q94 138 88 168Q76 187 73 196L78 205Q69 235 85 265Q95 289 119 310Q142 334 171 324L239 278L255 260L298 206L300 318L162 372L58 325Z",
        "#bc5740"
      ) +
        path(
          "M38 115Q122 40 242 75L319 150L271 233L251 256L239 247Q244 214 225 186Q209 166 171 150Q187 161 187 176Q151 164 129 130Q114 158 85 174L41 223Z",
          "#c86542"
        ) +
        path(
          "M72 121Q114 91 135 99L152 134L131 118L105 139L87 152L77 190L62 190Z",
          "#9d4034"
        ) +
        path(
          "M162 126Q190 158 218 159L245 179L249 211L234 204Q236 195 213 172L183 167Z",
          "#ffbc6d"
        ) +
        cheeks() +
        path("M244 247Q227 282 193 305L223 292L243 276L252 256Z", "#ffd188") +
        line("M151 334Q177 333 236 287L255 265", "#f59554", 3) +
        fade(
          0.5,
          line(
            "M186 294L191 291M211 281L216 278M182 299L185 297",
            "#bb543d",
            1.3
          )
        )
    )
  );
}

const leftWhite =
  "M76 196Q79 181 94 179Q115 175 125 196Q112 211 93 206Q81 204 76 196Z";
const rightWhite =
  "M166 194Q174 175 194 173Q216 171 228 188Q221 202 205 204Q178 207 166 194Z";

function iris(
  x: number,
  y: number,
  sx: number,
  sy: number,
  side: string,
  white: string,
  prefix: string
) {
  return (
    path(white, "#fff3d4") +
    clip(
      `${prefix}white-${side}`,
      path(white, "#fff"),
      move(
        x + sx,
        y + sy,
        oval(0, 0, 15, 17, paint(`${prefix}iris`), ink, 2.4) +
          dot(0, -2, 9.8, "#231a23") +
          path("M-12 5Q-4 17 10 8Q0 21 -12 5", "#d98540") +
          fade(0.75, dot(-7, -3, 2.3, "#efa063")) +
          dot(5, -5, 3.6, "#fffeef") +
          dot(9, -2, 1.7, "#ffeed1") +
          dot(-5, 9, 1.3, "#ffe3a2")
      ) + fade(0.2, move(0, -17, path(white, ink)))
    ) +
    path(white, "none", cocoa, 1.3)
  );
}

export type Expression = (typeof faceRows)[number];

function eyes(
  pose: Expression,
  x: number,
  y: number,
  prefix: string,
  side: number
) {
  const close = pose === "Blink" || pose === "Asleep";
  const wink = pose === "Wink";
  const lift = {
    Wonder: -10,
    Focus: 5,
    Smile: 0,
    Wink: 0,
    Blink: 1,
    Drowsy: 4,
    Asleep: 5,
  }[pose];
  const openness = {
    Wonder: 1.11,
    Focus: 0.68,
    Smile: 0.79,
    Wink: 0.92,
    Blink: 1,
    Drowsy: 0.39,
    Asleep: 1,
  }[pose];
  const leftBrow = move(
    0,
    lift + (wink ? -7 : 0),
    path(
      "M68 170Q85 154 106 158L123 161Q130 164 126 169Q123 172 114 169Q87 162 68 170Z",
      ink
    ) + line("M77 163Q96 152 116 161M122 163L126 165", "#442129", 1.45)
  );
  const rightBrow = move(
    0,
    lift + (wink ? 4 : 0),
    path(
      "M161 164Q161 160 178 156Q207 147 232 163Q213 157 197 161L171 168Q161 171 161 164Z",
      ink
    ) + line("M169 159Q200 144 220 157M180 155L167 157", "#482632", 1.6)
  );
  const left = close
    ? path("M73 190Q94 207 122 194Q99 215 78 198L71 192Z", ink)
    : iris(105, 193, x, y, "left", leftWhite, prefix) +
      path("M72 198Q74 179 92 176Q116 171 126 197Q103 167 78 199Z", ink) +
      line("M80 200Q86 207 104 207", cocoa, 1.6);
  const right =
    close || wink
      ? path(
          wink
            ? "M166 198Q188 175 224 190L233 187L225 196Q196 189 166 198Z"
            : "M166 193Q192 207 227 187Q215 211 185 204Q174 202 166 193Z",
          ink
        )
      : iris(195, 189, x, y, "right", rightWhite, prefix) +
        path(
          "M164 197Q171 170 196 170Q212 169 225 182L234 181L226 191Q201 157 164 197Z",
          ink
        ) +
        line("M201 204Q217 204 224 193", cocoa, 1.8);
  return (
    gradient(`${prefix}iris`, ["#191520", "#462532", "#8c4527"], 0, 1) +
    group(
      side < 0
        ? "translate(107 0) scale(.66 1) translate(-100 0)"
        : "translate(0 0)",
      leftBrow +
        group(`translate(0 193) scale(1 ${openness}) translate(0 -193)`, left) +
        line("M79 181Q91 169 109 175", "#a34b38", 1.65) +
        line("M88 212Q100 217 111 212", "#b3523f", 1.6)
    ) +
    group(
      side > 0
        ? "translate(194 0) scale(.65 1) translate(-195 0)"
        : "translate(0 0)",
      rightBrow +
        group(
          `translate(0 193) scale(1 ${openness}) translate(0 -193)`,
          right
        ) +
        line("M176 175Q195 162 215 172", "#a34b38", 1.65) +
        line("M192 210Q206 212 214 207", "#b3523f", 1.6)
    ) +
    (wink ? line("M217 203L226 200M220 207L225 206", "#ac4538", 1.6) : "")
  );
}

export function mouth(pose: Expression) {
  if (pose === "Asleep") {
    return (
      line("M117 268Q147 277 183 263", cocoa, 3.2) +
      line("M137 280Q151 283 162 279", umber, 1.8)
    );
  }
  if (pose === "Wonder") {
    return (
      oval(149, 273, 13, 12, "#682931", ink, 2.7) +
      path("M140 277Q147 268 158 278Q151 287 140 277", "#ed7564") +
      line("M142 291Q148 294 154 290", umber, 2)
    );
  }
  if (pose === "Focus") {
    return (
      line("M125 272Q136 269 153 271L170 269", cocoa, 3.8) +
      line("M139 279Q147 282 155 279", umber, 2.3)
    );
  }
  if (pose === "Wink") {
    return (
      path(
        "M113 265Q143 273 195 254Q180 287 149 287Q127 286 113 265Z",
        "#773032",
        cocoa,
        3.4
      ) +
      path(
        "M119 267Q153 273 189 258Q184 265 180 268Q157 277 127 274Z",
        "#fff4d8"
      ) +
      path("M140 284Q151 276 166 282Q152 288 140 284Z", "#fb886a") +
      line("M139 292Q148 294 162 291", umber, 2)
    );
  }
  return (
    path(
      "M111 264Q131 260 144 265Q161 259 191 257Q176 277 149 278Q129 279 111 264Z",
      "#df7351"
    ) +
    path(
      "M109 261Q135 268 165 263Q182 260 192 255Q185 264 166 267Q133 273 109 261Z",
      "#4b2026"
    ) +
    line("M108 266L113 261M187 254Q192 254 194 259", "#913e32", 2.3) +
    line("M134 282Q149 287 164 279", "#b24935", 2.4) +
    line("M139 275L152 274", "#ffbc76", 2.5)
  );
}

export const headAnchor = [842, 269] as const;
export const headScale = 0.67;
// The ears sit behind the jaw. As the face turns, the temple reveals
// the far ear and covers the near ear without switching silhouettes.
export const profile = () =>
  move(
    ...headAnchor,
    group("translate(25 8) scale(.905 .973)", nape()) +
      group("translate(6 0)", ear()) +
      group("translate(346 0) scale(-1 1)", ear()),
    0,
    headScale
  );
export const faceBase = () => move(...headAnchor, face(), 0, headScale);
const locks = (layer: string) =>
  move(
    ...headAnchor,
    group("translate(12 9) scale(.926 .949)", layer),
    0,
    headScale
  );
export const fringe = () => locks(hair());
export const strands = () => locks(looseStrands());
export const tuft = () => locks(cowlick());
export const features = (
  pose: Expression = "Smile",
  x = 0,
  y = 0,
  prefix = ""
) => {
  const turn = Math.abs(x) === 8 ? Math.sign(x) : 0;
  const gaze = turn ? turn * 5 : x;
  return move(
    ...headAnchor,
    nose(turn) +
      eyes(pose, gaze, y, prefix, turn) +
      move(turn > 0 ? -12 : -7 * turn, 0, mouth(pose)),
    0,
    headScale
  );
};
export const portrait = (pose: Expression = "Smile", gazeX = 0, gazeY = 0) =>
  profile() +
  faceBase() +
  features(pose, gazeX, gazeY) +
  tuft() +
  fringe() +
  strands();
