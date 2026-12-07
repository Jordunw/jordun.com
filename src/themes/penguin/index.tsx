"use client";

import { useSearchParams } from "next/navigation";
import type { Content } from "@/content";
import type { ThemeProps } from "../themes";
import { fontVariables } from "./fonts";
import { Footer, Header, type Strip } from "./Frame";
import { slug, usePage, type PageId } from "./nav";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Experience, { selectedJob } from "./pages/Experience";
import Home from "./pages/Home";
import IglooPage from "./pages/Igloo";
import StagePage from "./pages/Stage";
import MapPage from "./pages/Map";
import Projects from "./pages/Projects";
import "./penguin.css";
import Backdrop from "./scenes/Backdrop";
import { activePlaces } from "./scenes/places";
import { ZOOM_SCRIPT, useZoomFit } from "./zoom";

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
          "Press Play Now to explore the island",
        ].filter((t): t is string => !!t),
      };
    }
    case "about":
      return {
        links: [
          { label: "About Me", to: { page: "about" }, active: true },
          { label: "Resumé", to: { href: links.resume, external: true } },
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
        links: content.projects.map((p) => ({
          label: p.title,
          to: { href: p.href, external: p.kind === "repo" },
        })),
      };
    case "map":
      return {
        links: activePlaces(content).map((p) => ({ label: p.label, to: p.to })),
      };
    case "igloo":
      return {
        links: [
          { label: "Map", to: { page: "map" } },
          { label: "My Igloo", to: { page: "igloo" }, active: true },
          { label: "About Me", to: { page: "about" } },
        ],
      };
    case "stage":
      return {
        links: [
          { label: "Map", to: { page: "map" } },
          { label: "The Stage", to: { page: "stage" }, active: true },
          { label: "My Igloo", to: { page: "igloo" } },
        ],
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
  useZoomFit();
  return (
    <div
      className={`theme-penguin ${fontVariables} relative flex flex-col overflow-x-clip`}
    >
      {/* zooms the page to the window before it is painted (zoom.ts) */}
      <script dangerouslySetInnerHTML={{ __html: ZOOM_SCRIPT }} />
      <Header
        content={content}
        page={page}
        strip={stripFor(page, content, job)}
      />
      <main className="relative">
        {page !== "home" && <Backdrop />}
        {page === "home" && <Home content={content} />}
        {page === "about" && <About content={content} />}
        {page === "experience" && <Experience content={content} job={job} />}
        {page === "projects" && <Projects content={content} />}
        {page === "contact" && <Contact content={content} />}
        {page === "map" && <MapPage content={content} />}
        {page === "igloo" && <IglooPage />}
        {page === "stage" && <StagePage />}
      </main>
      <Footer content={content} />
    </div>
  );
}
