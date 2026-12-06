import type { ReactNode } from "react";
import { montserrat } from "@/app/fonts/fonts";
import type { Content } from "@/content";
import Footer from "./Footer";
import Navbar from "./Navbar";
import "./classic.css";

/** The classic theme's frame: nav bar, page, contact buttons. The Deadlock dashboard and the 404 page use it
 *  too, whatever theme is picked. */
const Chrome = ({
  content,
  themePicker,
  children,
}: {
  content: Content;
  themePicker?: ReactNode;
  children: ReactNode;
}) => {
  return (
    <div className="theme-classic flex flex-col min-h-screen">
      <main className={`${montserrat.className} antialiased flex-1`}>
        <Navbar content={content} />
        <div>{children}</div>
      </main>
      <Footer content={content} extra={themePicker} />
    </div>
  );
};

export default Chrome;
