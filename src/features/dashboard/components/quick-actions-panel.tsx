import { quickActions } from "@/features/dashboard/data/quick-actions";
import { QuickActionCard } from "@/features/dashboard/components/quick-action-card";

export function QuickActionsPanel() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Practice scripts</h2>
      <div className="grid gap-x-8 divide-y border-y lg:grid-cols-2">
        {quickActions.map((action) => (
          <QuickActionCard
            key={action.title}
            title={action.title}
            description={action.description}
            href={action.href}
          />
        ))}
      </div>
    </div>
  );
};
