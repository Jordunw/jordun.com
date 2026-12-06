"use client";

import { Fragment } from "react";
import { LinkHoverAnimation, scrollToSection } from "@/utils";
import ThemePicker from "../ThemePicker";
import type { ThemeProps } from "../themes";
import Chrome from "./Chrome";
import ProjectRow from "./ProjectRow";

export default function Classic({ content }: ThemeProps) {
  return (
    <Chrome
      content={content}
      themePicker={
        <ThemePicker
          current="classic"
          className="mx-1 h-12 cursor-pointer rounded-md border bg-backgroundlight px-2 text-sm text-cwhite transition-all duration-100 ease-in-out hover:-translate-y-1 hover:bg-primarylight hover:shadow-xl"
        />
      }
    >
      <div className="flex flex-col items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-32">
        {/* TITLE */}
        <div className="flex flex-col min-w-full items-center align-middle h-screen py-[25vh] overflow-hidden">
          <div>
            <h1 className="md:lg:text-7xl text-4xl text-cwhite font-bold text-nowrap overflow-hidden">
              {content.firstName}&apos;s Portfolio
            </h1>
          </div>
          <div className="py-10">
            <h3 className="md:lg:text-2xl text-sm text-primarylight font-semibold overflow-hidden">
              {content.role}
              <br />
              {content.school} - {content.location}
            </h3>
          </div>
          <button
            className="mt-auto md:lg:mb-0 mb-4"
            onClick={() => scrollToSection("about", false)}
          >
            <div className="size-10 animate-bounce rounded-md p-2 ring-1 bg-transparent ring-white/20">
              <svg className="size-6 text-primarylight fill-none stroke-current">
                <path d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
              </svg>
            </div>
          </button>
        </div>

        {/* ABOUT ME */}
        <div className="py-8"></div>
        <div
          id="about"
          className="flex flex-col min-w-full items-center rounded-md pt-4"
        >
          <div className="pb-4">
            <h2 className="text-2xl text-cwhite font-semibold">About Me</h2>
          </div>
          <p className="md:lg:text-lg text-sm text-cwhite md:lg:max-w-3xl max-w-sm text-pretty">
            {content.about.map((part, i) => (
              <Fragment key={i}>
                {typeof part === "string" ? (
                  part
                ) : (
                  <a className="group relative" href={part.href}>
                    {part.text}
                    <LinkHoverAnimation />
                  </a>
                )}
              </Fragment>
            ))}
            <br />
            <br />
          </p>
        </div>
        <div className="py-8"></div>
        {/* END ABOUT ME */}

        {/* Work experience */}
        <div
          id="experience"
          className="flex flex-col min-w-full items-center rounded-md pt-4"
        >
          <p className="text-2xl font-semibold text-cwhite max-w-3xl">
            Work Experience
          </p>
          <div className="flex flex-col py-2"></div>
          {content.experience.map((job, i) => (
            <div key={job.company} className="flex flex-row space-x-4 py-2 max-w-3xl w-full">
              <div
                // the cards alternate the direction of their gradient
                className={`flex-1 bg-gradient-to-tr ${
                  i % 2 ? "from-primarygradient2 to-primarygradient" : "from-primarygradient to-primarygradient2"
                } p-6 rounded-md shadow-lg hover:-translate-y-1 hover:shadow-xl transition-all duration-200 ease-in-out cursor-pointer`}
                onClick={() => window.open(job.url, "_blank")}
              >
                <h3 className="md:lg:text-xl text-lg text-cwhite font-semibold">
                  {job.title}
                </h3>
                <p className="md:lg:text-sm text-xs text-cwhite mt-2">
                  {job.company} - {job.location}
                  <br />
                  <i>
                    {job.start} - {job.end ?? "Present"}
                  </i>
                </p>
                <p className="text-cwhite mt-2">{job.summary}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="py-8"></div>

        {/* PROJECTS */}
        <div
          id="projects"
          className="flex flex-col min-w-full items-center rounded-md py-4"
        >
          <div className="pb-4">
            <h2 className="text-2xl text-cwhite font-semibold">
              Personal Projects
            </h2>
          </div>
          {content.projects.map((project) => (
            <ProjectRow key={project.href} project={project} />
          ))}
        </div>
        <div className="py-12"></div>
        {/* SKILLS */}
        {/* TODO- ADD SKILLS SECTION
        <div
          id="skills"
          className="flex flex-col min-w-full items-center rounded-md"
        >
          <div className="pb-4">
            <h2 className="text-2xl text-cwhite font-semibold">Skills</h2>
          </div>
          <p className="md:lg:text-lg text-sm text-cwhite md:lg:max-w-3xl max-w-sm text-pretty"></p>
          <div className="py-12"></div>
        </div>
        */}
      </div>
    </Chrome>
  );
}
