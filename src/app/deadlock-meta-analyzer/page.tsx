import type { Metadata } from "next";
import Dashboard from "./_components/Dashboard";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Deadlock Meta Analyzer",
  description: "State-adjusted hero, item, counter and build analysis of recent Deadlock matches.",
};

// The page shell is static; the dashboard loads its data (public/data/deadlock-meta, written by
// deadlock-analysis: python -m dla.dashboard) in the browser.
export default function DeadlockMetaAnalyzer() {
  return <Dashboard />;
}
