import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input, Select } from "@/components/ui";
import { projectsApi } from "@/features/projects/api/projects.api";
import { squadsApi } from "@/features/squads/api/squads.api";
import { PROFILE_LIMITS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import { YesNoRadio } from "./YesNoRadio";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
    errors?: ProfileFormErrors;
    form: ProfileFormState;
    updateField: ProfileFormUpdater;
}

const READONLY_FIELD_CLASS = "bg-slate-50 text-slate-500 cursor-not-allowed";

export function ProjectDataSection({ form, updateField, errors = {} }: Props) {
    const { data: projectsPage } = useQuery({
        queryKey: ["projects-active-options"],
        queryFn: () => projectsApi.getActive({ page: 0, size: 200 }),
    });

    const { data: squadsPage, isLoading: loadingSquads } = useQuery({
        queryKey: ["squads-active-options"],
        queryFn: () => squadsApi.getActive({ page: 0, size: 200 }),
    });

    const projectOptions = useMemo(
        () => [
            { value: "", label: "Não vinculado" },
            ...(projectsPage?.content ?? []).map((p: { id: string; name: string }) => ({
                value: p.id,
                label: p.name,
            })),
        ],
        [projectsPage]
    );

    const squadOptions = useMemo(
        () => [
            { value: "", label: loadingSquads ? "Carregando..." : "Não vinculado" },
            ...(squadsPage?.content ?? []).map((s: { id: string; name: string }) => ({
                value: s.id,
                label: s.name,
            })),
        ],
        [squadsPage, loadingSquads]
    );

    return (
        <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Input
                    label="Área Contratante *"
                    value={form.contractingArea}
                    error={errors.contractingArea}
                    maxLength={PROFILE_LIMITS.CONTRACTING_AREA}
                    showCounter
                    onChange={(e) => updateField("contractingArea", e.target.value)}
                />
                <Input
                    label="Centro de Custo *"
                    value={form.costCenter}
                    maxLength={PROFILE_LIMITS.COST_CENTER}
                    showCounter
                    error={errors.costCenter}
                    onChange={(e) => updateField("costCenter", e.target.value)}
                />
                <Input
                    label="Data Entrada *"
                    type="date"
                    value={form.projectEntryDate}
                    error={errors.projectEntryDate}
                    onChange={(e) => updateField("projectEntryDate", e.target.value)}
                />
                <YesNoRadio
                    label="Recurso Billable? *"
                    value={form.billable}
                    error={errors.billable}
                    onChange={(v) => updateField("billable", v)}
                />
                <YesNoRadio
                    label="Onboarding Porto? *"
                    value={form.portoOnboarding}
                    error={errors.portoOnboarding}
                    onChange={(v) => updateField("portoOnboarding", v)}
                />
                <Input
                    label="Gerente de Projeto"
                    value={form.projectManagerName}
                    placeholder="Não vinculado"
                    readOnly
                    disabled
                    className={READONLY_FIELD_CLASS}
                />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select
                    label="Projeto"
                    value={form.allocationProjectId}
                    options={projectOptions}
                    disabled
                    className={READONLY_FIELD_CLASS}
                />
                <Select
                    label="Squad"
                    value={form.allocationSquadId}
                    options={squadOptions}
                    disabled
                    className={READONLY_FIELD_CLASS}
                />
            </div>
        </>
    );
}
