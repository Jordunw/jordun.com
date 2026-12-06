"use client";

import { useSearchParams } from "next/navigation";
import type { Content } from "@/content";
import type { ThemeProps } from "../themes";
import IceEdges from "./art/IceEdges";
import { lilita, luckiest } from "./fonts";
import { Footer, Header, type Strip } from "./Frame";
import { slug, usePage, type PageId } from "./nav";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Experience, { selectedJob } from "./pages/Experience";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import "./penguin.css";

// Penguin Island: the site as a 2011-era kids' game website. Pages are /?page=<id> (see nav.tsx).

function stripFor(page: PageId, content: Content, job: string | null): Strip {
  const { links } = content;
  switch (page) {
    case "home": {
      const current = content.experience.find((j) => !j.end);
      const featured = content.projects.find((p) => p.featured);
      return {
        ticker: [
          current && `Now: ${current.title} at ${current.company}`,
          featured && `New project: ${featured.title}`,
          "Click a building to explore the island",
        ].filter((t): t is string => !!t),
      };
    }
    case "about":
      return {
        links: [
          { label: "About Me", to: { page: "about" }, active: true },
          { label: "Résumé", to: { href: links.resume, external: true } },
          { label: "Contact", to: { page: "contact" } },
        ],
      };
    case "experience": {
      const sel = selectedJob(content, job);
      return {
        links: content.experience.map((j) => ({
          label: j.company,
          to: { page: "experience" as const, params: { job: slug(j.company) } },
          active: j === sel,
        })),
      };
    }
    case "projects":
      return {
        links: content.projects.map((p) => ({ label: p.title, to: { href: p.href, external: p.kind === "repo" } })),
      };
    case "contact":
      return {
        links: [
          { label: "Email", to: { href: `mailto:${links.email}` } },
          { label: "LinkedIn", to: { href: links.linkedin, external: true } },
          { label: "GitHub", to: { href: links.github, external: true } },
        ],
      };
  }
}

export default function PenguinIsland({ content }: ThemeProps) {
  const page = usePage();
  const job = useSearchParams().get("job");
  return (
    <div className={`theme-penguin ${lilita.variable} ${luckiest.variable} relative flex min-h-screen flex-col overflow-x-clip`}>
      {page !== "home" && <IceEdges />}
      <Header content={content} page={page} strip={stripFor(page, content, job)} />
      <main>
        {page === "home" && <Home content={content} />}
        {page === "about" && <About content={content} />}
        {page === "experience" && <Experience content={content} job={job} />}
        {page === "projects" && <Projects content={content} />}
        {page === "contact" && <Contact content={content} />}
      </main>
      <Footer content={content} />
    </div>
  );
}
