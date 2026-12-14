import { FloatingActionButton, Pagination } from "@/components/ui";
import { ArrowLeft, ArrowRight, Loader2, UsersRoundIcon } from "lucide-react";
import { MatchTable } from "../MatchTable/MatchTable";
import { useEffect, useMemo, useState } from "react";
import { MatchFilters } from "../MatchFilters/MatchFilters";
import { isResourceAllocated, type Match, type MatchAvailabilityFilter, type MatchSquadFilter } from "../../types/types";
import { SummaryMatchModal } from "../SummaryMatchModal/SummaryMatchModal";
import { useQuery } from "@tanstack/react-query";
import { vagasApi } from "../../api/vagas.api";
import toast from "react-hot-toast";

const MATCH_PAGE_SIZE = 9;

interface Props {
    vagaId?: string;
    selectedMatches?: Match[];
    onSelectedMatchesChange?: (matches: Match[]) => void;
    onSaveSelection?: () => void;
    saveLabel?: string;
    isSavingSelection?: boolean;
    onProceedToAllocation?: () => void;
    onBack?: () => void;
    isAdvancing?: boolean;
}

export function MatchResources({
    vagaId,
    selectedMatches = [],
    onSelectedMatchesChange,
    onSaveSelection,
    saveLabel = "Salvar alterações",
    isSavingSelection = false,
    onProceedToAllocation,
    onBack,
    isAdvancing = false,
}: Props) {
    const [page, setPage] = useState(0);
    const [pageSize, setPageSizeState] = useState(MATCH_PAGE_SIZE);
    const [search, setSearch] = useState("");
    const [squad, setSquad] = useState<MatchSquadFilter>("all");
    const [availability, setAvailability] = useState<MatchAvailabilityFilter>("all");
    const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

    const trimmedSearch = search.trim();

    useEffect(() => {
        setPage(0);
    }, [search, squad, availability]);

    const { data: squadsPage } = useQuery({
        queryKey: ["squads", "active-options"],
        queryFn: () => vagasApi.getSquads(0, 100),
    });

    const squadOptions = useMemo(() => {
        const options = [{ value: "all", label: "Todas" }];
        if (squadsPage?.content) {
            squadsPage.content.forEach((s: { name: string }) => {
                if (s.name) options.push({ value: s.name, label: s.name });
            });
        }
        return options;
    }, [squadsPage]);

    const {
        data: candidatesData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["vagas", vagaId, "matches", page, pageSize, trimmedSearch, availability],
        queryFn: () =>
            vagasApi.getMatches(vagaId!, {
                page,
                size: pageSize,
                search: trimmedSearch || undefined,
                availability: availability !== "all" ? availability : undefined,
            }),
        enabled: Boolean(vagaId),
    });

    const candidates = useMemo(() => {
        const content = candidatesData?.content ?? [];
        if (squad === "all") return content;
        return content.filter((c) => c.squadName?.toLowerCase() === squad.toLowerCase());
    }, [candidatesData?.content, squad]);

    const totalPages = candidatesData?.totalPages ?? 1;
    const totalElements = candidatesData?.totalElements ?? 0;

    function setPageSize(size: number) {
        setPage(0);
        setPageSizeState(size);
    }

    const selectedIds = useMemo(() => (selectedMatches || []).map((m) => m.id), [selectedMatches]);

    function handleToggleSelect(match: Match) {
        if (!onSelectedMatchesChange) return;
        if (isResourceAllocated(match.availability)) return;
        const exists = selectedIds.includes(match.id);
        if (exists) {
            onSelectedMatchesChange(selectedMatches.filter((m) => m.id !== match.id));
        } else {
            onSelectedMatchesChange([...selectedMatches, match]);
        }
    }

    function handleSelectAll(visible: Match[]) {
        if (!onSelectedMatchesChange) return;
        const selectable = visible.filter((m) => !isResourceAllocated(m.availability));
        const allSelected = selectable.length > 0 && selectable.every((m) => selectedIds.includes(m.id));
        if (allSelected) {
            const selectableIds = new Set(selectable.map((m) => m.id));
            onSelectedMatchesChange(selectedMatches.filter((m) => !selectableIds.has(m.id)));
        } else {
            const current = [...selectedMatches];
            selectable.forEach((m) => {
                if (!current.some((c) => c.id === m.id)) {
                    current.push(m);
                }
            });
            onSelectedMatchesChange(current);
        }
    }

    function handleClearFilters() {
        setSearch("");
        setSquad("all");
        setAvailability("all");
        setPage(0);
    }

    function handleView(match: Match) {
        setSelectedMatch(match);
    }

    function handleProceedToAllocation() {
        if (selectedMatches.length === 0 || selectedMatches.some((match) => isResourceAllocated(match.availability))) {
            toast("Preencha os campos obrigatórios e revise os dados destacados.", {icon: "ℹ️",});
            return;
        }
        onProceedToAllocation?.();
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
                <UsersRoundIcon className="size-6 shrink-0 text-pink" aria-hidden="true" />
                <div className="min-w-0">
                    <h2 className="text-xl font-bold text-slate-900">Ranking de Recursos</h2>
                    <p className="mt-0.5 text-sm text-slate-400">
                        Recursos elegíveis ordenados pela aderência aos requisitos da vaga.
                    </p>
                </div>
            </div>

            <MatchFilters
                search={search}
                squad={squad}
                availability={availability}
                squadOptions={squadOptions}
                onSearchChange={setSearch}
                onSquadChange={setSquad}
                onAvailabilityChange={setAvailability}
                onClear={handleClearFilters}
            />

            {!vagaId ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
                    Salve as informações da vaga para calcular e visualizar os candidatos compatíveis.
                </div>
            ) : isLoading ? (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 shadow-card">
                    <Loader2 className="size-8 animate-spin text-pink" />
                    <p className="mt-3 text-sm font-medium text-slate-600">
                        Calculando compatibilidade dos candidatos...
                    </p>
                </div>
            ) : isError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600 shadow-card">
                    Ocorreu um erro ao carregar os candidatos compatíveis. Verifique se o backend está ativo e tente novamente.
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
                        <MatchTable
                            data={candidates}
                            selectedIds={selectedIds}
                            onToggleSelect={onSelectedMatchesChange ? handleToggleSelect : undefined}
                            onSelectAll={onSelectedMatchesChange ? handleSelectAll : undefined}
                            onView={handleView}
                        />
                        <Pagination
                            className="mt-0 py-4 px-4 border-t-0"
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            totalItems={totalElements}
                            pageSize={pageSize}
                            onPageSizeChange={setPageSize}
                        />
                    </div>

                    {onProceedToAllocation && (
                        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                            <div className="text-sm text-slate-600">
                                {selectedMatches.length === 0 ? (
                                    <span>Nenhum recurso selecionado para alocação</span>
                                ) : (
                                    <span className="font-semibold text-slate-800">
                                        {selectedMatches.length} {selectedMatches.length === 1 ? "recurso selecionado" : "recursos selecionados"} para alocação
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {(onBack || (onProceedToAllocation && vagaId && !isLoading && !isError)) && (
                <div className="fixed bottom-6 right-6 z-40 flex max-w-[calc(100vw-3rem)] flex-wrap items-center justify-end gap-3">
                    {onBack && (
                        <FloatingActionButton
                            floating={false}
                            variant="secondary"
                            label="Voltar"
                            icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                            disabled={isAdvancing}
                            onClick={onBack}
                        />
                    )}
                    {onProceedToAllocation && vagaId && !isLoading && !isError && onSaveSelection && (
                        <FloatingActionButton
                            floating={false}
                            variant="secondary"
                            label={saveLabel}
                            loading={isSavingSelection}
                            disabled={isSavingSelection || isAdvancing}
                            onClick={onSaveSelection}
                        />
                    )}
                    {onProceedToAllocation && vagaId && !isLoading && !isError && (
                        <FloatingActionButton
                            floating={false}
                            label="Avançar para Alocação"
                            icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                            iconPosition="right"
                            loading={isAdvancing}
                            disabled={isAdvancing}
                            onClick={handleProceedToAllocation}
                        />
                    )}
                </div>
            )}

            {selectedMatch && (
                <SummaryMatchModal
                    match={selectedMatch}
                    onClose={() => setSelectedMatch(null)}
                />
            )}
        </div>
    );
}
