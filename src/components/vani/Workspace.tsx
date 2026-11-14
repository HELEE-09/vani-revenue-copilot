import { CalendarDays, FileText, KanbanSquare } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useVani, type Tab } from "@/lib/vani/store";

import { MeetingsPanel } from "./MeetingsPanel";
import { PipelinePanel } from "./PipelinePanel";
import { ProposalPanel } from "./ProposalPanel";

export function Workspace() {
  const { state, dispatch } = useVani();
  const tabs: { id: Tab; label: string; short: string; icon: typeof KanbanSquare; count: number }[] = [
    { id: "pipeline", label: "CRM Board", short: "CRM", icon: KanbanSquare, count: state.deals.length },
    { id: "proposal", label: "Proposal & SOW", short: "SOW", icon: FileText, count: state.proposals.length },
    { id: "meetings", label: "Meetings", short: "Meetings", icon: CalendarDays, count: state.meetings.length },
  ];
  return (
    <Tabs value={state.tab} onValueChange={(v) => dispatch({ type: "tab", tab: v as Tab })}>
      <TabsList className="grid h-auto w-full grid-cols-3 rounded-2xl border bg-card p-1.5 shadow-card">
        {tabs.map((t) => (
          <TabsTrigger
            key={t.id}
            value={t.id}
            className="relative gap-1.5 rounded-xl py-2.5 text-[13px] font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm sm:text-sm"
          >
            <t.icon className="size-4" />
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
            <span className="font-mono text-[11px] opacity-70">{t.count}</span>
            {state.flash[t.id] && (
              <span className="absolute right-2 top-2 size-2.5 rounded-full bg-accent ring-2 ring-card" aria-label="Updated" />
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="pipeline" className="mt-4">
        <PipelinePanel />
      </TabsContent>
      <TabsContent value="proposal" className="mt-4">
        <ProposalPanel />
      </TabsContent>
      <TabsContent value="meetings" className="mt-4">
        <MeetingsPanel />
      </TabsContent>
    </Tabs>
  );
}
