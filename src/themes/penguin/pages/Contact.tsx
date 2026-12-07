"use client";

import Image from "next/image";
import type { Content } from "@/content";
import Character from "../art/Character";
import { ActionBadge, ArrowLink, Sheet } from "../ui";

export default function Contact({ content }: { content: Content }) {
  const { email, linkedin, github, resume } = content.links;
  const boxes = [
    {
      icon: "/email-mark.svg",
      title: "Email",
      detail: email,
      href: `mailto:${email}`,
      cta: "Send mail",
    },
    {
      icon: "/linkedin-mark.svg",
      title: "LinkedIn",
      detail: "Let's connect",
      href: linkedin,
      cta: "Open profile",
    },
    {
      icon: "/github-mark.svg",
      title: "GitHub",
      detail: github.replace(/^https?:\/\//, ""),
      href: github,
      cta: "See my code",
    },
  ];
  return (
    <Sheet
      title="Contact"
      action={
        <ActionBadge
          to={{ href: resume, external: true }}
          label="Resumé"
          character="auntArctic"
        />
      }
    >
      <div>
        <p className="text-[15px]">
          I host all of my public projects on GitHub. Check them out to see my
          work.
        </p>
        <br />
        <p className="text-[15px]">
          You can reach me through email or LinkedIn, whether for business or
          just to say hi. I&apos;d love to hear from you!
        </p>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {boxes.map((b) => (
          <section
            key={b.title}
            className="pg-cream flex flex-col items-center p-5 text-center"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#1b1b1b] bg-white">
              <Image src={b.icon} alt="" width={30} height={30} />
            </span>
            <h2 className="pg-display mt-3 text-[24px] text-[var(--pg-title)]">
              {b.title}
            </h2>
            <p className="mt-1 flex-1 break-all text-[13px]">{b.detail}</p>
            <a
              href={b.href}
              target={b.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              className="pg-bigpill mt-5 h-[44px] px-6"
            >
              <span className="pg-display pg-outline-thin relative text-[17px] text-white">
                {b.cta}
              </span>
            </a>
          </section>
        ))}
      </div>
      <section className="pg-ice mt-8 flex flex-col items-center gap-6 p-6 sm:flex-row">
        <Character
          id="rookie"
          className="h-[160px] w-auto max-w-none shrink-0 hover:scale-110 transition-transform duration-300"
        />
        <div>
          <h2 className="pg-display text-[24px] text-[#0052ae]">
            Looking for the catalogue?
          </h2>
          <p className="mt-1 text-[14px]">
            You can browse all of my experience and skills on my resumé.
          </p>
          <ArrowLink to={{ href: resume, external: true }} className="mt-4">
            Open my resumé
          </ArrowLink>
        </div>
      </section>
    </Sheet>
  );
}
