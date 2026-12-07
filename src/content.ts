// Everything the site says about me. Every theme in src/themes renders this its own way, so text, jobs,
// projects and links change here, never in a theme.

/** A run of prose: plain text, or a link. */
export type Inline = string | { text: string; href: string };

export interface Job {
  title: string;
  company: string;
  location: string;
  url: string;
  start: string;
  /** omitted for my current job */
  end?: string;
  summary: string;
}

export interface Project {
  title: string;
  href: string;
  /** "repo": its source on GitHub. "page": a page on this site. */
  kind: "repo" | "page";
  /** one or two sentences on what it is */
  summary?: string;
  /** the project to show off first (themes may badge it as new) */
  featured?: boolean;
  /**
   * a picture of it, from public/ (e.g. "/quickball.webp"; .webp, .png, .jpg or .svg), for themes that show one.
   * An icon or logo with a transparent background, about 600 pixels across, suits them best.
   */
  image?: string;
}

export interface Content {
  name: string;
  firstName: string;
  role: string;
  school: string;
  location: string;
  /** IANA time zone, for themes that show my local time */
  timezone: string;
  about: Inline[];
  links: { github: string; linkedin: string; email: string; resume: string };
  /** in display order */
  experience: Job[];
  projects: Project[];
}

const GITHUB = "https://github.com/Jordunw";

export const content: Content = {
  name: "Forest McKinney",
  firstName: "Forest",
  role: "Software Developer",
  school: "Drexel University",
  location: "Philadelphia, PA",
  timezone: "America/New_York",
  about: [
    "I am a computer science major at ",
    { text: "Drexel University", href: "https://drexel.edu" },
    " (grad. 2027). I have 2.5 years of professional experience in web development, as well as several years " +
      "worth of personal experience in desktop application and game development.",
  ],
  links: {
    github: GITHUB,
    linkedin: "https://www.linkedin.com/in/forest-mckinney-059907256",
    email: "fwm27@drexel.edu",
    resume: "/Forest_McKinney_Resume_2025.pdf",
  },
  experience: [
    {
      title: "Software Developer",
      company: "Nuuly/URBN",
      location: "Philadelphia, PA",
      url: "https://nuuly.com/",
      start: "Sept 2024",
      end: "Apr 2025",
      summary: "Backend development and maintenance of cloud-based web applications in Kotlin.",
    },
    {
      title: "Software Developer",
      company: "Apex Fintech Solutions",
      location: "Philadelphia, PA",
      url: "https://apexfintechsolutions.com/",
      start: "Sept 2023",
      end: "Sept 2024",
      summary: "Full stack development on tax and wealth applications in Java, PostgreSQL, and AngularJS.",
    },
    {
      title: "Application Engineer",
      company: "Vanguard",
      location: "Malvern, PA",
      url: "https://vanguard.com/",
      start: "Sept 2025",
      summary:
        "Application architecture and development in AWS (Lambda, S3, Eventbridge), software resiliency " +
        "testing, and SLO creation & monitoring.",
    },
  ],
  projects: [
    { title: "Handmade Synthesizer", href: `${GITHUB}/synthesizer`, kind: "repo" },
    {
      title: "Personal Website",
      href: `${GITHUB}/jordun.com`,
      kind: "repo",
      summary: "This site, made with Next.js and Tailwind.",
    },
    {
      title: "Deadlock Meta Analyzer",
      href: "/deadlock-meta-analyzer",
      kind: "page",
      summary: "State-adjusted hero, item, counter and build analysis of recent Deadlock matches.",
      featured: true,
    },
    {
      title: "Quickball",
      href: `${GITHUB}/quickball`,
      kind: "repo",
      summary: "A Target drop watcher written to help me catch late-night Pokemon TCG restocks.",
      image: "/quickball.webp",
    },
  ],
};
