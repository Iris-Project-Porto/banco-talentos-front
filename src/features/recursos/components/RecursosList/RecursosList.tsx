import { useEffect } from "react";
import { Card, Pagination } from "@/components/ui";
import { PersonCard } from "@/features/profiles";
import type { UserProfile } from "@/features/profiles";
import { useRecursosList, deriveStatusRecurso } from "../../hooks/useRecursosList";
import { RecursosFilters } from "../RecursosFilters/RecursosFilters";

export function RecursosList() {
    const {
        filters,
        setFilter,
        setStatusTab,
        applyFilters,
        clearFilters,
        page,
        setPage,
        pageSize,
        setPageSize,
        profiles,
        totalElements,
        totalPages,
        isLoading,
        isError,
        skillParam,
        projects,
    } = useRecursosList();

    const activeStatus = filters.statusRecurso || "AVAILABLE";
    const statusTabs = [
        { value: "AVAILABLE" as const, label: "Disponível" },
        { value: "ALLOCATED" as const, label: "Alocado" },
        { value: "PENDING_REGISTRATION" as const, label: "Cadastro pendente" },
    ];

    useEffect(() => {
        if (!filters.statusRecurso && setStatusTab) {
            setStatusTab("AVAILABLE");
        }
    }, [filters.statusRecurso, setStatusTab]);

    return (
        <>
            <RecursosFilters
                filters={filters}
                projects={projects}
                onChange={setFilter}
                onApply={applyFilters}
                onClear={clearFilters}
            />

            <div className="flex gap-6 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Status dos recursos">
                {statusTabs.map((tab) => (
                    <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={activeStatus === tab.value}
                        onClick={() => setStatusTab(tab.value)}
                        className={`whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
                            activeStatus === tab.value
                                ? "border-pink text-pink"
                                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {skillParam && (
                <div className="flex w-fit items-center gap-2 rounded-md border border-pink/20 bg-pink/10 px-3 py-1.5 text-pink">
                    <span className="text-sm font-semibold">Skill: {skillParam}</span>
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="transition-colors hover:text-pink-dark"
                        title="Remover filtro"
                    >
                        ×
                    </button>
                </div>
            )}

            {isLoading ? (
                <p className="text-sm text-slate-400">Carregando...</p>
            ) : isError ? (
                <Card className="py-12 text-center">
                    <p className="text-sm text-slate-400">Não foi possível carregar os recursos.</p>
                </Card>
            ) : (
                <>
                    <p className="text-sm text-slate-500">
                        {totalElements} pessoa{totalElements !== 1 ? "s" : ""} no total
                    </p>

                    {profiles.length === 0 ? (
                        <Card className="py-12 text-center">
                            <p className="text-sm text-slate-400">Nenhum talento encontrado.</p>
                        </Card>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {profiles.map((profile: UserProfile) => (
                                    <PersonCard
                                        key={profile.id}
                                        id={profile.id}
                                        name={profile.name ?? "?"}
                                        email={profile.email}
                                        photoUrl={profile.photoUrl}
                                        area={profile.area}
                                        nivel={profile.levelOverride ?? profile.level ?? profile.nivel}
                                        resourceStatus={deriveStatusRecurso(profile)}
                                        skills={profile.skills}
                                        createdAt={profile.createdAt}
                                        registrationStatus={profile.registrationStatus}
                                    />
                                ))}
                            </div>

                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={totalElements}
                                pageSize={pageSize}
                                onPageSizeChange={setPageSize}
                            />
                        </>
                    )}
                </>
            )}
        </>
    );
}
