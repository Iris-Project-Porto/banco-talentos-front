import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { profilesApi } from "../../api/profiles.api";
import type { UserProfile } from "../../types/profile";

export interface DashData {
    total: number;
    active: number;
    pending: number;
    topSkillsByProficiency?: { name: string; score: number }[];
    levelCount?: Record<string, number>;
}

export const ALOCACAO_COLORS: Record<string, string> = {
    "Disponível": "#10B981",
    "Alocado": "#3B82F6",
};

export function useDashboardStats() {
    const { data: dashData, isLoading: loadingDash } = useQuery<DashData>({
        queryKey: ['dashboard-data'],
        queryFn: profilesApi.getDashboard,
    });

    const { data: activeProfilesData, isLoading: loadingActiveProfiles } = useQuery({
        queryKey: ['profiles-ativos'],
        queryFn: () => profilesApi.getAtivos(0, 1000)
    });

    const activeProfiles: UserProfile[] = activeProfilesData?.content || [];

    const stats = useMemo(() => {
        if (!dashData) return null;

        const recursosDisponiveis = activeProfiles.filter(
            (p) => p.resourceStatus !== "ALLOCATED"
        ).length;
        const recursosAlocados = activeProfiles.filter(
            (p) => p.resourceStatus === "ALLOCATED"
        ).length;

        const alocacaoMap: Record<string, number> = {};
        if (activeProfiles.length > 0) {
            if (recursosDisponiveis > 0) alocacaoMap["Disponível"] = recursosDisponiveis;
            if (recursosAlocados > 0) alocacaoMap["Alocado"] = recursosAlocados;
        }

        const alocacaoEntries = Object.entries(alocacaoMap).sort((a, b) => b[1] - a[1]);
        const maxAlocacao = alocacaoEntries.reduce((m, [, v]) => Math.max(m, v), 1);
        const disponiveisBench = recursosDisponiveis;

        const skillsToRender = dashData.topSkillsByProficiency || [];
        const maxSkill = skillsToRender.reduce((m: number, s: any) => Math.max(m, s.score), 1);

        const nivelCalculado = {
            Jr: dashData.levelCount?.Jr || dashData.levelCount?.JUNIOR || 0,
            Pleno: dashData.levelCount?.Pleno || dashData.levelCount?.PLENO || 0,
            Sr: dashData.levelCount?.Sr || dashData.levelCount?.SENIOR || 0,
        };

        return {
            dashData,
            alocacaoMap,
            alocacaoEntries,
            maxAlocacao,
            disponiveisBench,
            recursosDisponiveis,
            recursosAlocados,
            nivelCalculado,
            skillsToRender,
            maxSkill
        };
    }, [activeProfiles, dashData]);

    return {
        loading: loadingDash || loadingActiveProfiles,
        stats,
        allProfilesLength: activeProfiles.length
    };
}