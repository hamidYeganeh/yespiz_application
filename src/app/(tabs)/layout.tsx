import type { ReactNode } from "react";
import { AppEntry } from "../launch/app-entry";
import { MainTabs } from "./main-tabs";
import "../profile/profile.css";
import "./tabs.css";
import "./dock-motion.css";

export default function TabLayout({ children }: { children: ReactNode }) {
  return <AppEntry>{children}<MainTabs /></AppEntry>;
}
