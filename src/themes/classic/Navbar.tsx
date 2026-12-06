"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Content } from "@/content";
import { scrollToSection, LinkHoverAnimation } from "@/utils";

const SectionLink = ({ id, children }: { id: string; children: ReactNode }) => {
  return (
    <button onClick={() => scrollToSection(id)} className="relative group">
      {children}
      <LinkHoverAnimation />
    </button>
  );
};

const Navbar = ({ content }: { content: Content }) => {
  return (
    <nav className="text-cwhite mx-[5vw] my-[1vw]">
      <div className="py-4 flex items-center justify-between border-secondary max-w-5xl mx-auto">
        <div className="md:lg:text-3xl text-base font-semibold group text-nowrap">
          <Link href="/" className="relative">
            {content.name}
            <span className="absolute left-0 -bottom-1 block h-0.5 bg-primarylight w-0 transition-all duration-300 group-hover:w-full ease-out"></span>
          </Link>
        </div>
        <div className="md:lg:text-base text-xs flex md:lg:space-x-4 space-x-2">
          <SectionLink id="about">About</SectionLink>
          <SectionLink id="experience">Experience</SectionLink>
          <SectionLink id="projects">Projects</SectionLink>
          <Link href={content.links.resume} className="relative group" target="_blank">
            Resume
            <LinkHoverAnimation />
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
