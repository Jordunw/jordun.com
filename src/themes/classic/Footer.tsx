import Image from "next/image";
import type { ReactNode } from "react";
import type { Content } from "@/content";

interface ButtonProps {
  to: string;
  children: ReactNode;
}

const FooterButton: React.FC<ButtonProps> = ({ to, children }) => {
  return (
    <a href={to} target="_blank" rel="noopener noreferrer" className="px-1">
      <button className="w-12 h-12 rounded-md bg-backgroundlight hover:bg-primarylight hover:-translate-y-1 hover:shadow-xl transition-all duration-100 ease-in-out border flex items-center justify-center">
        {children}
      </button>
    </a>
  );
};

/** The contact buttons, fixed to the bottom right. `extra` goes before them (the home page's theme picker). */
const Footer = ({ content, extra }: { content: Content; extra?: ReactNode }) => {
  const { email, linkedin, github } = content.links;
  return (
    <footer className="fixed bottom-0 left-0 w-full p-4">
      <div className="flex justify-end md:lg:space-x-4 space-x-1">
        {extra}
        <FooterButton to={"mailto:" + email}>
          <Image src="/email-mark.svg" alt="Email" width={28} height={28} className="filter invert" />
        </FooterButton>
        <FooterButton to={linkedin}>
          <Image src="/linkedin-mark.svg" alt="LinkedIn" width={22} height={22} className="filter invert" />
        </FooterButton>
        <FooterButton to={github}>
          <Image src="/github-mark-white.svg" alt="GitHub" width={24} height={24} />
        </FooterButton>
      </div>
    </footer>
  );
};

export default Footer;
