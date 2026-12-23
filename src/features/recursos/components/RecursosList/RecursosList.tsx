import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Card, ConfirmModal, Pagination } from "@/components/ui";
import { getApiError } from "@/lib/axios";
import { PersonCard, profilesApi, type UserProfile } from "@/features/profiles";
import { useRecursosList, deriveStatusRecurso } from "../../hooks/useRecursosList";
import { RecursosFilters } from "../RecursosFilters/RecursosFilters";
import { recursosApi } from "../../api/recursos.api";

export function RecursosList() {
    const queryClient = useQueryClient();
    const [profileToDeactivate, setProfileToDeactivate] = useState<UserProfile | null>(null);
    const [profileToDelete, setProfileToDelete] = useState<UserProfile | null>(null);
    const {
        viewActive,
        setViewActive,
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
        skills,
    } = useRecursosList();

    const deactivateMutation = useMutation({
        mutationFn: (profileId: string) => profilesApi.deactivateProfile(profileId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["profiles-catalog"] });
            setProfileToDeactivate(null);
            toast.success("Perfil inativado com sucesso.");
        },
        onError: (error) => {
            toast.error(getApiError(error, "Não foi possível inativar o perfil."));
        },
    });

    const deleteMutation = useMutation({
        mutationFn: recursosApi.delete,
        onSuccess: (_, id) => {
            queryClient.removeQueries({ queryKey: ["talento", id] });
            queryClient.removeQueries({ queryKey: ["profile-equipments", id] });
            for (const key of ["profiles-catalog", "profiles-ativos", "dashboard-data", "squads"]) {
                queryClient.invalidateQueries({ queryKey: [key] });
            }
            setProfileToDelete(null);
            setPage(0);
            toast.success("Recurso e conta de acesso excluídos com sucesso.");
        },
        onError: (error) => {
            toast.error(getApiError(error, "Não foi possível excluir o recurso."));
        },
    });

    function confirmDeletion() {
        if (!profileToDelete || deleteMutation.isPending) return;
        deleteMutation.mutate(profileToDelete.id);
    }

    function confirmDeactivation() {
        if (profileToDeactivate) {
            deactivateMutation.mutate(profileToDeactivate.id);
        }
    }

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
            <div className="flex w-fit items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                    type="button"
                    onClick={() => setViewActive(true)}
                    className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                        viewActive ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                    }`}
                >
                    Ativos
                </button>
                <button
                    type="button"
                    onClick={() => setViewActive(false)}
                    className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                        !viewActive ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                    }`}
                >
                    Pendentes / Inativos
                </button>
            </div>

            <RecursosFilters
                filters={filters}
                skills={skills}
                skillParam={skillParam}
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
                                        isActive={profile.status === "ACTIVE"}
                                        name={profile.name ?? "?"}
                                        email={profile.email}
                                        photoUrl={profile.photoUrl}
                                        area={profile.area}
                                        nivel={profile.levelOverride ?? profile.level ?? profile.nivel}
                                        resourceStatus={deriveStatusRecurso(profile)}
                                        skills={profile.skills}
                                        createdAt={profile.createdAt}
                                        registrationStatus={profile.registrationStatus}
                                        status={profile.status}
                                        onDeactivate={() => setProfileToDeactivate(profile)}
                                        onDelete={() => setProfileToDelete(profile)}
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
            {profileToDelete && (
                <ConfirmModal
                    title="Excluir recurso?"
                    message={`Deseja realmente excluir ${profileToDelete.name ?? "este recurso"}? O perfil e a conta de acesso serão excluídos permanentemente.`}
                    confirmLabel="Excluir"
                    loading={deleteMutation.isPending}
                    onConfirm={confirmDeletion}
                    onClose={() => {
                        if (!deleteMutation.isPending) setProfileToDelete(null);
                    }}
                />
            )}
            {profileToDeactivate && (
                <ConfirmModal
                    title="Inativar este perfil?"
                    message={`Deseja realmente inativar ${profileToDeactivate.name ?? "este perfil"}?`}
                    confirmLabel="Inativar"
                    cancelLabel="Cancelar"
                    loading={deactivateMutation.isPending}
                    onConfirm={confirmDeactivation}
                    onClose={() => {
                        if (!deactivateMutation.isPending) {
                            setProfileToDeactivate(null);
                        }
                    }}
                />
            )}
        </>
    );
}
