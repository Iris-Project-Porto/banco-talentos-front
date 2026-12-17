import type { ReactNode } from "react";

export type ProjectFormTab = "general" | "squads";

const TABS_ACTIVE: { id: ProjectFormTab; label: string, active: boolean }[] = [
    { id: "general", label: "Dados Gerais", active: true },
    { id: "squads", label: "Squads Participantes", active: true },
];

const TABS_INACTIVE: { id: ProjectFormTab; label: string, active: boolean }[] = [
    { id: "general", label: "Dados Gerais", active: true },
    { id: "squads", label: "Squads Participantes", active: false },
];

function TabButton({
    active,
    onClick,
    children,
    disabled = false,
}: {
    active: boolean;
    onClick: () => void;
    children: ReactNode;
    disabled: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                    ? "border-pink text-pink"
                    : "border-transparent text-slate-500 hover:text-slate-700"
            } ${disabled ? "opacity-50" : ""}`}
            disabled={disabled}
        >
            {children}
        </button>
    );
}

interface Props {
    active: ProjectFormTab;
    onChange: (tab: ProjectFormTab) => void;
    isInactive: boolean;
}

export function ProjectFormTabs({ active, onChange, isInactive }: Props) {
    return (
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 px-7">
            {(isInactive ? TABS_INACTIVE : TABS_ACTIVE).map((tab) => (
                <TabButton
                    key={tab.id}
                    active={active === tab.id}
                    onClick={() => onChange(tab.id)}
                    disabled={!tab.active}
                >
                    {tab.label}
                </TabButton>
            ))}
        </div>
    );
}
