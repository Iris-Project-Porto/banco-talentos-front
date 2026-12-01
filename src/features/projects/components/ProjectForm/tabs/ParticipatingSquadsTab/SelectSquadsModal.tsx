import { useCallback, useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";
import { Button, Input, Pagination } from "@/components/ui";
import { Squad } from "@/features/squads/types/types";
import { ParticipatingSquadsTable } from "./ParticipatingSquadsTable";
import type { TableSelection } from "@/components/ui/Table/Table";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { squadsApi } from "@/features/squads";

interface Props {
    onClose: () => void;
    onConfirm?: (selected: Squad[]) => void;
    initialSelected?: Squad[];
}

export function SelectSquadsModal({  onClose, onConfirm,  initialSelected = [] }: Props) {
    const [search, setSearch] = useState("");
    const [selectedSquads, setSelectedSquads] = useState<Squad[]>(initialSelected);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSizeState] = useState(10);
    const { data } = useQuery({
        queryKey: ['squads', 'ACTIVE', page, pageSize, search],
        queryFn: () => squadsApi.getActive({ page, size: pageSize, search }),
        placeholderData: keepPreviousData,
    });
    const squads = data?.content || [];
    const totalPages = data?.totalPages ?? 1;

    function setPageSize(size: number) {
        setPage(0);
        setPageSizeState(size);
    }

    function handleSearchChange(value: string) {
        setSearch(value);
        setPage(0);
    }

    const toggleRow = useCallback((squad: Squad) => {
        setSelectedSquads((prev) =>
            prev.some((selected) => selected.id === squad.id)
                ? prev.filter((selected) => selected.id !== squad.id)
                : [...prev, squad],
        );
    }, []);

    const toggleAll = useCallback((checked: boolean) => {
        const visibleIds = squads.map((squad) => squad.id);

        setSelectedSquads((prev) =>
            checked
                ? [
                    ...prev,
                    ...squads.filter(
                        (squad) => !prev.some((selected) => selected.id === squad.id),
                    ),
                ]
                : prev.filter((squad) => !visibleIds.includes(squad.id)),
        );
    }, [squads]);

    const selectedIds = useMemo(
        () => selectedSquads.map((squad) => squad.id),
        [selectedSquads],
    );

    const selection = useMemo<TableSelection<Squad>>(() => ({
        selectedKeys: selectedIds,
        onToggleRow: toggleRow,
        onToggleAll: toggleAll,
    }), [selectedIds, toggleRow, toggleAll]);

    function handleConfirm() {
        onConfirm?.(selectedSquads);
        onClose();
    }

    const selectedCount = selectedSquads.length;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

            <div className="relative bg-white rounded-2xl shadow-login w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="flex items-center justify-between px-7 py-5 border-b border-slate-200">
                    <div className="flex flex-col gap-0.5">
                        <h2 className="text-lg font-bold text-slate-900">
                            Selecionar Squads
                        </h2>
                        <p className="text-sm text-slate-400">Selecione uma ou mais squads para adicionar ao projeto.</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-xl leading-none"
                    >
                        &times;
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-7 py-5 flex flex-col gap-4">
                    <div className="relative shrink-0">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 z-10" />
                        <Input
                            placeholder="Buscar por nome da squad"
                            value={search}
                            onChange={(event) => handleSearchChange(event.target.value)}
                            className="pl-9 pr-3"
                        />
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden shrink-0">
                        <ParticipatingSquadsTable
                            data={squads}
                            emptyMessage="Nenhuma squad encontrada"
                            selection={selection}
                        />
                    </div>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={data?.totalElements ?? 0}
                        pageSize={pageSize}
                        onPageSizeChange={setPageSize}
                        className="shrink-0"
                    />
                </div>

                <div className="px-7 py-5 border-t border-slate-200 flex items-center justify-between shrink-0">
                    <p className="text-sm text-slate-500">
                        Total selecionados: <span className="font-semibold text-slate-900">{selectedCount}</span>
                    </p>

                    <div className="flex items-center gap-3">
                        <Button type="button" variant="secondary" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            disabled={selectedCount === 0}
                            onClick={handleConfirm}
                        >
                            {selectedCount > 1
                                ? `Adicionar ${selectedCount} squads`
                                : `Adicionar ${selectedCount} squad`}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
