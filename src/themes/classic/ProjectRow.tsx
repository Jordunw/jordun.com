"use client";

import Link from "next/link";
import type { Project } from "@/content";

const ACTION =
  "flex flex-col items-center w-[30%] py-3 px-3 h-full bg-gradient-to-r from-primarygradient to-primarygradient2 hover:from-primary hover:to-primarylight cursor-pointer justify-center";

const ProjectRow = ({ project }: { project: Project }) => {
  const label = (
    <span className="text-white font-semibold opacity-80">
      {project.kind === "repo" ? "View on GitHub" : "View Project"} &rarr;
    </span>
  );
  return (
    <div className="group py-2">
      <div className="md:lg:max-w-3xl max-w-[12rem] md:lg:min-w-[48rem] min-w-[24rem] max-h-48 rounded-lg border-2 border-secondary shadow-lg overflow-hidden relative">
        <div className="flex h-full">
          {/* left half header */}
          <div className="flex-1 flex items-center px-6 w-[70%]">
            <h3 className="text-lg text-cwhite text-nowrap font-semibold text-ellipsis overflow-hidden">
              {project.title}
            </h3>
          </div>
          {/* right half: a repo opens in a new tab, a page on this site in this one */}
          {project.kind === "repo" ? (
            <div className={ACTION} onClick={() => window.open(project.href, "_blank")}>
              {label}
            </div>
          ) : (
            <Link href={project.href} className={ACTION}>
              {label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectRow;
