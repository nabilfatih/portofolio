export const milestones = [
  {
    key: "medals",
    year: "2018–19",
    title: "Sukabumi",
    place: "Indonesia & Thailand",
    caption: "Math olympiads",
    detail:
      "I took first place in Sukabumi’s city round of the National Mathematics Olympiad in 2018. A year later, I won silver at PCCST in Thailand.",
  },
  {
    key: "flight",
    year: "2020",
    title: "From Indonesia to Germany",
    place: "Kaiserslautern, Germany",
    caption: "Studienkolleg Technik",
    detail:
      "I moved from Indonesia to Germany and spent March to August studying maths, mechanics and electronics at Hochschule Kaiserslautern.",
  },
  {
    key: "degree",
    year: "2020–24",
    title: "OTH Regensburg",
    place: "Regensburg, Germany",
    caption: "B.Sc. AI & Data Science",
    detail:
      "I earned a B.Sc. in Artificial Intelligence and Data Science. My thesis explored how conversational agents could look up evidence before answering.",
  },
  {
    key: "school",
    year: "2021–now",
    title: "Nakafa",
    period: "Feb 2021 – present",
    contribution:
      "Founded the learning platform and built its lesson reader, interactive maths exercises and Nina’s tutoring tools.",
    place: "Indonesia & Germany",
    caption: "Founder & lead product engineer",
    detail:
      "I started Nakafa in February 2021. The maths I studied in Indonesia and the lectures I took in Germany both found their way into the lessons.",
    project: "nakafa",
  },
  {
    key: "leaves",
    year: "2021–22",
    title: "eco2050",
    period: "Aug 2021 – Sep 2022",
    contribution:
      "Analysed sustainability data in Python and published the results for a general audience.",
    place: "Nuremberg, Germany",
    caption: "Working student in AI & data science",
    detail:
      "From August 2021 to September 2022, I researched sustainability at the eco2050 Institute and turned data into articles for the public.",
  },
  {
    key: "bridge",
    year: "2022–23",
    title: "Wemakefuture",
    period: "Mar 2022 – Dec 2023",
    contribution:
      "Built data synchronisation across applications and added code generation to 0CodeKit.",
    place: "Giessen, Germany",
    caption: "Full-stack developer",
    detail:
      "From March 2022 to December 2023, I built tools to keep data in sync across apps and added code generation to 0CodeKit.",
  },
  {
    key: "current",
    year: "2024",
    title: "Schneider Electric",
    period: "Jan – Jun 2024",
    contribution:
      "Built an internal app so the operations team could update records directly.",
    place: "Regensburg, Germany",
    caption: "Application developer",
    detail:
      "From January to June, I worked with the operations team to build an app they could use to update records themselves.",
  },
  {
    key: "city",
    year: "2024–26",
    title: "StrategyBridgeAI",
    period: "Jul 2024 – Jul 2026",
    contribution:
      "Designed and shipped Strategy Console with financial analysts, connecting spreadsheet inputs to their models.",
    place: "Munich, Germany",
    caption: "Product engineer",
    detail:
      "From July 2024 to July 2026, I worked with analysts to bring Strategy Console from the first sketch to production.",
    project: "strategy-console",
  },
  {
    key: "lantern",
    year: "2026",
    title: "Nakafa Studio",
    place: "Nuremberg, Germany",
    caption: "Stories in code",
    detail:
      "These days I’m drawing with TypeScript, too. Nenek Sukahati tells Indonesian ghost stories by lamplight.",
    project: "nenek-sukahati",
  },
] as const;

// The board is chronological. In the CV the current position comes first.
export const experience = milestones
  .filter((item) => "period" in item)
  .reverse()
  .sort(
    (a, b) =>
      Number(b.period.endsWith("present")) -
      Number(a.period.endsWith("present"))
  );
export const education = [
  {
    title: "OTH Regensburg",
    course: "B.Sc. Artificial Intelligence and Data Science",
    period: "2020 – 2024",
    summary:
      "Thesis on retrieval-augmented generation for conversational agents, graded 1.3.",
  },
  {
    title: "Hochschule Kaiserslautern",
    course: "Studienkolleg Technik",
    period: "Mar – Aug 2020",
    summary:
      "University preparation in mathematics, mechanics and electronics.",
  },
] as const;

export const identity = {
  name: "Nabil Fatih",
  fullName: "Nabil Akbarazzima Fatih",
  email: "nabilakbarazzima@gmail.com",
  city: "Nuremberg, Germany",
  github: "https://github.com/nabilfatih",
  linkedin: "https://www.linkedin.com/in/nabilfatih/",
  title: "Design & product engineer",
} as const;
