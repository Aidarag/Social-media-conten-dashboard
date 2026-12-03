import type { Metadata } from "next";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";

export const metadata: Metadata = {
  title: "imflow.",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col md:pl-[74px] pb-20 md:pb-8 min-h-screen min-w-0">
          <TopBar />
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </WorkspaceProvider>
  );
}
