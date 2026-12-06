// A client component because Next 15.1 drops the CSS a server not-found page imports (here the classic theme's
// colors and font) when the URL matches no route.
"use client";

import Link from "next/link";
import { content } from "@/content";
import Chrome from "@/themes/classic/Chrome";

export default function NotFound() {
  return (
    <Chrome content={content}>
      <div className="flex flex-col items-center py-[25vh] px-4 text-center">
        <h1 className="md:lg:text-7xl text-4xl text-cwhite font-bold">404</h1>
        <p className="py-6 md:lg:text-2xl text-sm text-primarylight font-semibold">
          This page could not be found.
        </p>
        <Link href="/" className="text-cwhite underline underline-offset-4 hover:text-primarylight">
          Back to the home page
        </Link>
      </div>
    </Chrome>
  );
}
