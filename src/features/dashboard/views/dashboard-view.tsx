import { PageHeader } from "@/components/page-header";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { TextInputPanel } from "@/features/dashboard/components/text-input-panel";
import { QuickActionsPanel } from "@/features/dashboard/components/quick-actions-panel";

export function DashboardView() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f2f6f4]">
      <PageHeader title="Dashboard" className="lg:hidden" />
      <div className="mx-auto max-w-5xl space-y-8 p-4 lg:p-10">
        <DashboardHeader />
        <TextInputPanel />
        <QuickActionsPanel />
      </div>
    </div>
  );
};
