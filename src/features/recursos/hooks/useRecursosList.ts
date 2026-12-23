import { useCallback, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { profilesApi, type UserProfile } from "@/features/profiles";
import { projectsApi } from "@/features/projects/api/projects.api";
import type { ProfileListFilters } from "../types/profileFilters";
import { EMPTY_PROFILE_FILTERS } from "../types/profileFilters";
import type { StatusRecurso } from "../types/recurso";
import { RECURSOS_PAGE_SIZE, STATUS_RECURSO_FILTER_OPTIONS } from "../utils/profileFilterOptions";
import { skillsApi } from "@/features/skills";

export function deriveStatusRecurso(profile: UserProfile): StatusRecurso | undefined {
    switch (profile.resourceStatus) {
        case "PENDING_REGISTRATION":
        case "AVAILABLE":
        case "ALLOCATED":
            return profile.resourceStatus;
        default:
            return undefined;
    }
}

function matchesBooleanFilter(value: boolean | null | undefined, filter: string): boolean {
    if (!filter) return true;
    if (value == null) return false;
    return String(value) === filter;
}

function matchesProfileFilters(profile: UserProfile, filters: ProfileListFilters): boolean {
    if (filters.nome.trim()) {
        const q = filters.nome.trim().toLowerCase();
        const matchesText =
            profile.name?.toLowerCase().includes(q) ||
            profile.email?.toLowerCase().includes(q) ||
            false;
        if (!matchesText) return false;
    }

    if (filters.statusRecurso && deriveStatusRecurso(profile) !== filters.statusRecurso) return false;
    if (filters.registrationStatus && profile.registrationStatus !== filters.registrationStatus) return false;

    if (filters.projectManagerName.trim()) {
        const q = filters.projectManagerName.trim().toLowerCase();
        if (!profile.projectManagerName?.toLowerCase().includes(q)) return false;
    }

    if (filters.allocationProjectId && profile.allocationProjectId !== filters.allocationProjectId) {
        return false;
    }

    if (!matchesBooleanFilter(profile.billable, filters.billable)) return false;
    if (!matchesBooleanFilter(profile.portoOnboarding, filters.portoOnboarding)) return false;

    if (filters.projectEntryDateFrom) {
        if (!profile.projectEntryDate || profile.projectEntryDate < filters.projectEntryDateFrom) {
            return false;
        }
    }

    if (filters.projectEntryDateTo) {
        if (!profile.projectEntryDate || profile.projectEntryDate > filters.projectEntryDateTo) {
            return false;
        }
    }

    if (filters.skillName) {
        const skillIds = profile.skills?.map((skill) => skill.name) ?? [];
        if (!skillIds.includes(filters.skillName)) return false;
    }

    return true;
}

export function hasProfileFilters(filters: ProfileListFilters): boolean {
    return Boolean(
        filters.nome.trim() ||
        filters.statusRecurso ||
        filters.registrationStatus ||
        filters.projectManagerName.trim() ||
        filters.allocationProjectId ||
        filters.billable ||
        filters.portoOnboarding ||
        filters.projectEntryDateFrom ||
        filters.projectEntryDateTo ||
        filters.skillName
    );
}

export function useRecursosList() {
    const [searchParams, setSearchParams] = useSearchParams();
    const skillParam = searchParams.get("skill") || "";
    const statusParam = STATUS_RECURSO_FILTER_OPTIONS.find(
        (option) => option.value === searchParams.get("statusRecurso"),
    )?.value || "";
    const initialFilters = { ...EMPTY_PROFILE_FILTERS, statusRecurso: statusParam };

    const [filters, setFilters] = useState<ProfileListFilters>(initialFilters);
    const [applied, setApplied] = useState<ProfileListFilters>(initialFilters);
    const [isLoading, setIsLoading] = useState(true);
    const [viewActive, setViewActive] = useState(true);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSizeState] = useState(RECURSOS_PAGE_SIZE);

    useEffect(() => {
        setFilters((prev) => ({ ...prev, statusRecurso: statusParam }));
        setApplied((prev) => ({ ...prev, statusRecurso: statusParam }));
        setPage(0);
        if(skillParam) {
            setFilters((prev) => ({ ...prev, skillName: skillParam }));
            setApplied((prev) => ({ ...prev, skillName: skillParam }));
        }
    }, [statusParam]);

    const selectedResourceStatus = applied.statusRecurso || "AVAILABLE";

    const activeProfilesQuery = useQuery({
        queryKey: ["profiles-catalog", "active", selectedResourceStatus],
        queryFn: () => profilesApi.getAtivos(0, 1000),
        enabled: viewActive,
        placeholderData: keepPreviousData,
        staleTime: 0,
        refetchOnMount: "always",
    });

    const pendingProfilesQuery = useQuery({
        queryKey: ["profiles-catalog", "active", selectedResourceStatus],
        queryFn: () =>
            profilesApi.getAllProfiles(
                    0,
                    1000,
                    undefined,
                    "PENDING_REGISTRATION",
                ),
        enabled: !viewActive,
        placeholderData: keepPreviousData,
        staleTime: 0,
        refetchOnMount: "always",
    });

    const inactiveProfilesQuery = useQuery({
        queryKey: ["profiles-catalog", "inactive"],
        queryFn: () => profilesApi.getInativos(0, 1000),
        enabled: !viewActive,
        placeholderData: keepPreviousData,
        staleTime: 0,
        refetchOnMount: "always",
    });

    const catalogQuery = viewActive ? activeProfilesQuery : (inactiveProfilesQuery && pendingProfilesQuery);

    const projectsQuery = useQuery({
        queryKey: ["projects-active-filter"],
        queryFn: () => projectsApi.getActive({ page: 0, size: 200 }),
        staleTime: 0,
        refetchOnMount: "always",
    });

    const skillsQuery = useQuery({
        queryKey: ["skills", "active", "assessment"],
        queryFn: () => skillsApi.getActiveSkills(0, 500),
    });

    const activeProfiles = useMemo<UserProfile[]>(
        () => {
            setIsLoading(true);
            const profiles = (activeProfilesQuery.data?.content ?? [])
                .filter((profile: UserProfile) => deriveStatusRecurso(profile) !== undefined);
            const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
            setIsLoading(false);
            return [...profiles].sort((a, b) =>
                collator.compare(a.name?.trim() ?? "", b.name?.trim() ?? ""),
            );
        },
        [activeProfilesQuery.data?.content],
    );

    const inactiveProfiles = useMemo<UserProfile[]>(
        () => {
            setIsLoading(true);
            const profiles = (inactiveProfilesQuery.data?.content ?? [])
                .filter((profile: UserProfile) => deriveStatusRecurso(profile) !== undefined);
            profiles.push(...(pendingProfilesQuery.data?.content ?? []).filter((profile: UserProfile) => deriveStatusRecurso(profile) !== undefined));
            const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
            setIsLoading(false);

            return [...profiles].sort((a, b) =>
                collator.compare(a.name?.trim() ?? "", b.name?.trim() ?? ""),
            );
        },
        [inactiveProfilesQuery.data?.content, pendingProfilesQuery.data?.content],
    );

    const currentProfiles = viewActive ? activeProfiles : inactiveProfiles;

    const projects = useMemo(
        () =>
            (projectsQuery.data?.content ?? []).map((project) => ({
                id: project.id,
                name: project.name,
            })),
        [projectsQuery.data?.content],
    );

    const skills = useMemo(
        () =>
            (skillsQuery.data?.content ?? []).map((skill) => ({
                id: skill.id,
                name: skill.name,
            })),
        [skillsQuery.data?.content],
    );

    const sortedSkills = useMemo(() => {
        const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
        return [...skills].sort((a, b) => collator.compare(a.name, b.name));
    }, [skills]);

    const filteredProfiles = useMemo(() => {
        if (!hasProfileFilters(applied)) return currentProfiles;
        return currentProfiles.filter((profile) => matchesProfileFilters(profile, applied));
    }, [currentProfiles, applied]);

    const totalElements = filteredProfiles.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));

    const pageProfiles = useMemo(() => {
        const start = page * pageSize;
        return filteredProfiles.slice(start, start + pageSize);
    }, [filteredProfiles, page, pageSize]);

    function setPageSize(size: number) {
        setPage(0);
        setPageSizeState(size);
    }

    const replaceFilters = useCallback((next: ProfileListFilters) => {
        setFilters(next);
        setApplied(next);
        setPage(0);
    }, []);

    const handleViewActiveChange = useCallback((active: boolean) => {
        setViewActive(active);
        setPage(0);
    }, []);

    function setFilter(key: keyof ProfileListFilters, value: string) {
        setFilters((prev) => ({ ...prev, [key]: value }));
        if (key === "skillName") {
            const params = new URLSearchParams(searchParams);
            if (value) {
                params.delete("skill");
            }
            setSearchParams(params, { replace: true });
        }
    }

    function applyFilters() {
        setPage(0);
        setApplied({ ...filters });
        const params = new URLSearchParams(searchParams);
        if (filters.statusRecurso) {
            params.set("statusRecurso", filters.statusRecurso);
        } else {
            params.delete("statusRecurso");
        }
        setSearchParams(params, { replace: true });
    }

    function clearFilters() {
        replaceFilters({ ...EMPTY_PROFILE_FILTERS });
        const params = new URLSearchParams(searchParams);
        params.delete("statusRecurso");
        params.delete("skill");
        setSearchParams(params, { replace: true });
    }

    function clearSkillFilter() {
        const params = new URLSearchParams(searchParams);
        params.delete("skill");
        setSearchParams(params);
        setPage(0);
    }

    function setStatusTab(status: StatusRecurso) {
        setViewActive(true);
        const next = { ...filters, statusRecurso: status };
        replaceFilters(next);
        const params = new URLSearchParams(searchParams);
        params.set("statusRecurso", status);
        setSearchParams(params, { replace: true });
    }

    return {
        viewActive,
        setViewActive: handleViewActiveChange,
        filters,
        setFilter,
        setStatusTab,
        applyFilters,
        clearFilters,
        page,
        setPage,
        pageSize,
        setPageSize,
        profiles: pageProfiles,
        totalElements,
        totalPages,
        isLoading,
        setIsLoading,
        isError: catalogQuery.isError,
        skillParam,
        clearSkillFilter,
        projects,
        skills: sortedSkills,
    };
}
