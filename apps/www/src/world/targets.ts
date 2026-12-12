import { Routes } from "#www/src/routes";
import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import { pendant, wallClock, windowFrame } from "./geometry.ts";
import type { Bounds } from "./layout.ts";
import { shapes } from "./layout.ts";
import { boardBox, shelfBox } from "./objects.ts";

export interface Target {
  readonly box: Bounds;
  readonly href?: string;
  readonly id: string;
  readonly label: string;
  readonly message?: Message;
  readonly point?: readonly [number, number];
  readonly pressed?: boolean;
}

export const targets = (model: Model): readonly Target[] => [
  {
    id: "display",
    label: "Selected work",
    href: Routes.Work.href(),
    box: [247, 404, 199, 190],
    point: [0.34, 0.36],
  },
  {
    id: "board",
    label: "My story",
    href: Routes.Story.href(),
    box: boardBox,
    point: [0.93, 0.82],
  },
  {
    id: "books",
    label: "Bookshelf",
    href: Routes.Books.href(),
    box: shelfBox,
    point: [0.5, 0.048],
  },
  {
    id: "camera",
    label: "Hide controls",
    message: Message.ToggledView(),
    box: [54, 454, 119, 83],
  },
  {
    id: "laptop",
    label: "More work",
    href: Routes.Work.href(),
    box: [-10, 618, 310, 252],
  },
  {
    id: "letter",
    label: "Contact",
    href: Routes.Contact.href(),
    box: [955, 850, 205, 100],
    point: [0.88, 0.24],
  },
  {
    id: "notes",
    label: "My notebook",
    href: Routes.Story.href(),
    box: [533, 870, 409, 132],
  },
  {
    id: "head",
    label: "Change expression",
    message: Message.ChangedExpression(),
    box: [848, 264, 228, 238],
  },
  {
    id: "clock",
    label: "Time and weather",
    message: Message.OpenedDialog({ dialog: "Clock" }),
    box: [
      wallClock.x - wallClock.radius,
      wallClock.y - wallClock.radius,
      wallClock.radius * 2,
      wallClock.radius * 2,
    ],
  },
  {
    id: "lamp",
    label: "Desk light",
    message: Message.ToggledLamp(),
    pressed: model.climate.lamp,
    box: [
      pendant.x - 125 * pendant.scale,
      pendant.y - 85 * pendant.scale,
      250 * pendant.scale,
      174 * pendant.scale,
    ],
  },
  {
    id: "window",
    label: "View the coast",
    message: Message.OpenedDialog({ dialog: "Clock" }),
    box: [1258, windowFrame.top + windowFrame.trim + 28, 430, 163],
  },
  {
    id: "ship",
    label: "Send the boat sailing",
    message: Message.Touched({ object: "ship" }),
    box: shapes.skiff,
  },
  {
    id: "curtain",
    label: "Catch the breeze",
    message: Message.Touched({ object: "curtain" }),
    box: [1817, 160, 169, 353],
  },
  {
    id: "leaves",
    label: "Rustle the leaves",
    message: Message.Touched({ object: "leaves" }),
    box: [1836, 875, 226, 223],
  },
  {
    id: "cat",
    label: model.catAwake ? "Let the cat nap" : "Pet the cat",
    message: Message.ToggledCat(),
    pressed: model.catAwake,
    box: [1200, 753, 310, 167],
  },
  {
    id: "bed",
    label: model.sleeping ? "Wake Nabil" : "Take a nap",
    message: Message.ToggledSleep(),
    pressed: model.sleeping,
    box: [1526, 610, 478, 222],
    point: [0.42, 0.64],
  },
  {
    id: "mic",
    label: model.sound ? "Mute the studio" : "Listen to the music",
    message: Message.ToggledSound(),
    pressed: model.sound,
    box: [596, 477, 147, 111],
  },
  {
    id: "keys",
    label: "Play the keyboard",
    message: Message.Touched({ object: "keys" }),
    box: [495, 756, 466, 88],
  },
  {
    id: "cup",
    label: "Warm the coffee",
    message: Message.Touched({ object: "cup" }),
    box: [356, 846, 169, 130],
  },
  {
    id: "chair",
    label: "Rock the chair",
    message: Message.Touched({ object: "chair" }),
    box: [1134, 468, 94, 140],
  },
];
