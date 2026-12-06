import type { ReactNode } from "react";
import { content } from "@/content";
import Chrome from "@/themes/classic/Chrome";

// The dashboard is outside the theme system: it keeps the classic frame whatever theme is picked.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Chrome content={content}>{children}</Chrome>;
}
