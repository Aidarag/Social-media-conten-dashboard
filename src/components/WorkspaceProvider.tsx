"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { Account, StoryReminder, WorkspaceSettings } from "@/lib/types";

interface WorkspaceContextValue {
  accounts: Account[];
  selectedAccountId: string; // "all" or account.id
  setSelectedAccountId: (id: string) => void;
  ideaStatusCounts: Record<string, number>;
  activeStories: StoryReminder[];
  settings: WorkspaceSettings | null;
  refDate: string;
  refreshShell: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  accounts: [],
  selectedAccountId: "all",
  setSelectedAccountId: () => {},
  ideaStatusCounts: {},
  activeStories: [],
  settings: null,
  refDate: new Date().toISOString().slice(0, 10),
  refreshShell: async () => {},
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [ideaStatusCounts, setIdeaStatusCounts] = useState<Record<string, number>>({});
  const [activeStories, setActiveStories] = useState<StoryReminder[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [refDate, setRefDate] = useState<string>(new Date().toISOString().slice(0, 10));

  const refreshShell = useCallback(async () => {
    try {
      const res = await fetch("/api/overview?period=30");
      if (!res.ok) return;
      const data = await res.json();
      setAccounts(data.accounts ?? []);
      setIdeaStatusCounts(data.ideaStatusCounts ?? {});
      setActiveStories(data.activeStories ?? []);
      setSettings(data.settings ?? null);
      if (data.refDate) setRefDate(data.refDate);
    } catch {
      // silent shell refresh failure
    }
  }, []);

  useEffect(() => {
    refreshShell();
  }, [refreshShell]);

  return (
    <WorkspaceContext.Provider
      value={{
        accounts,
        selectedAccountId,
        setSelectedAccountId,
        ideaStatusCounts,
        activeStories,
        settings,
        refDate,
        refreshShell,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
