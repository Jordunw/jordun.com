"use client";

import Project, { ProjectHTMLLink } from "./components/navbar/client/projects";
import { LinkHoverAnimation, scrollToSection } from "@/utils";

export default function Home() {
  return (
    <div className="flex flex-col items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-32">
      {/* TITLE */}
      <div className="flex flex-col min-w-full items-center align-middle h-screen py-[25vh] overflow-hidden">
        <div>
          <h1 className="md:lg:text-7xl text-4xl text-cwhite font-bold text-nowrap overflow-hidden">
            Forest&apos;s Portfolio
          </h1>
        </div>
        <div className="py-10">
          <h3 className="md:lg:text-2xl text-sm text-primarylight font-semibold overflow-hidden">
            Software Developer
            <br />
            Drexel University - Philadelphia, PA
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
          I am a computer science major at{" "}
          <a className="group relative" href="https://drexel.edu">
            Drexel University
            <LinkHoverAnimation />
          </a>{" "}
          (grad. 2027). I have 2.5 years of professional experience in web
          development, as well as several years worth of personal experience in
          desktop application and game development.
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
        <div className="flex flex-row space-x-4 py-2 max-w-3xl w-full">
          <div
            className="flex-1 bg-gradient-to-tr from-primarygradient to-primarygradient2 p-6 rounded-md shadow-lg hover:-translate-y-1 hover:shadow-xl transition-all duration-200 ease-in-out cursor-pointer"
            onClick={() => window.open("https://nuuly.com/", "_blank")}
          >
            <h3 className="md:lg:text-xl text-lg text-cwhite font-semibold">
              Software Developer
            </h3>
            <p className="md:lg:text-sm text-xs text-cwhite mt-2">
              Nuuly/URBN - Philadelphia, PA
              <br />
              <i>Sept 2024 - Apr 2025</i>
            </p>
            <p className="text-cwhite mt-2">
              Backend development and maintenance of cloud-based web
              applications in Kotlin.
            </p>
          </div>
        </div>
        <div className="flex flex-row space-x-4 py-2 max-w-3xl w-full">
          <div
            className="flex-1 bg-gradient-to-tr from-primarygradient2 to-primarygradient p-6 rounded-md shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-200 ease-in-out cursor-pointer"
            onClick={() =>
              window.open("https://apexfintechsolutions.com/", "_blank")
            }
          >
            <h3 className="md:lg:text-xl text-lg text-cwhite font-semibold">
              Software Developer
            </h3>
            <p className="md:lg:text-sm text-xs text-cwhite mt-2">
              Apex Fintech Solutions - Philadelphia, PA
              <br />
              <i>Sept 2023 - Sept 2024</i>
            </p>
            <p className="text-cwhite mt-2">
              Full stack development on tax and wealth applications in Java,
              PostgreSQL, and AngularJS.
            </p>
          </div>
        </div>
        <div className="flex flex-row space-x-4 py-2 max-w-3xl w-full">
          <div
            className="flex-1 bg-gradient-to-tr from-primarygradient to-primarygradient2 p-6 rounded-md shadow-lg hover:-translate-y-1 hover:shadow-xl transition-all duration-200 ease-in-out cursor-pointer"
            onClick={() => window.open("https://vanguard.com/", "_blank")}
          >
            <h3 className="md:lg:text-xl text-lg text-cwhite font-semibold">
              Application Engineer
            </h3>
            <p className="md:lg:text-sm text-xs text-cwhite mt-2">
              Vanguard - Malvern, PA
              <br />
              <i>Sept 2025 - Present</i>
            </p>
            <p className="text-cwhite mt-2">
              Application architecture and development in AWS (Lambda, S3,
              Eventbridge), software resiliency testing, and SLO creation &
              monitoring.
            </p>
          </div>
        </div>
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
        <Project git="synthesizer" title="Handmade Synthesizer" />
        <Project git="jordun.com" title="Personal Website" />
        <ProjectHTMLLink
          link="/deadlock-meta-analyzer"
          title="Deadlock Meta Analyzer"
        />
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
  );
}
