"use client";

import { useState } from "react";
import { ContentSection } from "@/components/layout/ContentSection";
import { BarList, Progress, Tree } from "@/components/ui";
import { costs, money, shortMoney } from "./data";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Every department and team, with what it spends on. */
const parts = costs.flatMap(({ id, label, planned, teams }) => {
  const perTeam = teams.map((team) => ({ ...team, spent: sum(team.items.map(({ value }) => value)) }));
  const spent = sum(perTeam.map((team) => team.spent));
  return [
    { id, label, spent, planned, items: perTeam.map((team) => ({ label: team.label, value: team.spent })) },
    ...perTeam.map((team) => ({ id: team.id, label: team.label, spent: team.spent, planned: undefined, items: team.items })),
  ];
});
const getPart = (id: string) => parts.find((part) => part.id === id)!;

const nodes = costs.map(({ id, label, teams }) => ({
  id,
  label,
  end: shortMoney(getPart(id).spent),
  children: teams.map((team) => ({ id: team.id, label: team.label, end: shortMoney(getPart(team.id).spent) })),
}));

/** Departments on the left, what the chosen one spends on the right. */
export function Costs() {
  const [selectedId, setSelectedId] = useState("operations");
  const { label, spent, planned, items } = getPart(selectedId);

  return (
    <ContentSection title="Costs by department" description="This year, in US dollars. Select a department or a team.">
      <div className="grid rounded-lg border border-border max-sm:divide-y max-sm:divide-border sm:grid-cols-2 sm:divide-x sm:divide-border">
        <div className="p-2">
          <Tree label="Departments" nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} defaultOpen={["operations", "commercial"]} />
        </div>
        <div className="space-y-4 p-4">
          <div>
            <h3 className="font-medium">{label}</h3>
            <p className="text-xl font-semibold tabular-nums">{money(spent)}</p>
          </div>
          {planned && (
            <Progress label="Of the budget" value={(spent / planned) * 100} valueText={`${Math.round((spent / planned) * 100)}% of ${shortMoney(planned)}`} />
          )}
          <BarList items={items} />
        </div>
      </div>
    </ContentSection>
  );
}
