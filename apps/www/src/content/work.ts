import { Schema } from "effect";

export const ProjectId = Schema.Literals([
  "nakafa",
  "nenek-sukahati",
  "strategy-console",
  "aksara-system",
  "nina-tutor",
  "buildledger",
]);

export type ProjectId = typeof ProjectId.Type;

interface Project {
  readonly action: string;
  readonly craft: string;
  readonly href: string;
  readonly line: string;
  readonly medium: string;
  readonly name: string;
}

export const projects = {
  nakafa: {
    name: "Nakafa",
    medium: "Education · Founder",
    line: "A classroom you can take apart.",
    craft:
      "I started Nakafa in 2021. Drag a vector, work through an exam, or ask a question without leaving the lesson.",
    href: "https://nakafa.com/en",
    action: "Explore Nakafa",
  },
  "nenek-sukahati": {
    name: "Nenek Sukahati",
    medium: "Animation · Nakafa Studio",
    line: "Indonesian ghost stories, drawn in code.",
    craft:
      "One oil lamp lights Nenek’s room. I built a cast from moving parts, down to the shape of a mouth between syllables.",
    href: "https://www.youtube.com/@neneksukahati",
    action: "Watch a story",
  },
  "strategy-console": {
    name: "Strategy Console",
    medium: "Product engineering · StrategyBridgeAI",
    line: "From an analyst’s sketch to a working product.",
    craft:
      "I built the first release with analysts in Munich. They could edit assumptions in a spreadsheet and follow the results through a financial model.",
    href: "https://www.strategybridge.ai/",
    action: "Visit StrategyBridgeAI",
  },
  "aksara-system": {
    name: "Aksara",
    medium: "Publishing · Nakafa",
    line: "A paper trail for every lesson.",
    craft:
      "I built the system that checks lesson files, signs each release and verifies what students see. A bad release can be rolled back.",
    href: "https://github.com/nakafaai/aksara",
    action: "Read the source",
  },
  "nina-tutor": {
    name: "Nina",
    medium: "Applied AI · Nakafa",
    line: "A tutor with the same page open as you.",
    craft:
      "I connected Nina to the current lesson and to tools for research and calculation. I test which tool she picks and what her citations support.",
    href: "https://github.com/nakafaai/nakafa.com",
    action: "Read the source",
  },
  buildledger: {
    name: "BuildLedger",
    medium: "Product design · Engineering",
    line: "What did we agree on at the site meeting?",
    craft:
      "I turned construction meeting notes into editable records. The team can trace a decision back to the conversation that started it.",
    href: "https://github.com/nabilfatih/buildledger",
    action: "View on GitHub",
  },
} as const satisfies Record<ProjectId, Project>;

export const projectPath = (id: ProjectId) => `/work/${id}` as const;
