"use client";
import { RecoveryScreen } from "./components/recovery-screen";

export default function AppError({ retry }: { retry: () => void }) {
  return <RecoveryScreen retry={retry} />;
}
