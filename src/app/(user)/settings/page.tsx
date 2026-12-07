import type { Metadata } from "next";
import { loadSettingsData } from "@/features/settings/data";
import { SettingsShell } from "@/features/settings/components/SettingsShell";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const data = await loadSettingsData();
  return <SettingsShell data={data} />;
}
