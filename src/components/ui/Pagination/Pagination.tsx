import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface Props {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    totalItems?: number;
    pageSize?: number;
    onPageSizeChange?: (pageSize: number) => void;
    className?: string;
}

const pageSizeOptions = [10, 20, 50];

export function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    totalItems,
    pageSize,
    onPageSizeChange,
    className,
}: Props) {
    const [pageInput, setPageInput] = useState(String(currentPage + 1));
    const showResultsCount = totalItems !== undefined && pageSize !== undefined && onPageSizeChange !== undefined;

    useEffect(() => {
        setPageInput(String(currentPage + 1));
    }, [currentPage]);

    if (totalPages <= 1 && (!showResultsCount || totalItems === 0)) return null;

    function commitPage() {
        const requestedPage = Number(pageInput);
        if (!Number.isInteger(requestedPage) || requestedPage < 1) {
            setPageInput(String(currentPage + 1));
            return;
        }

        const nextPage = Math.min(requestedPage, totalPages) - 1;
        setPageInput(String(nextPage + 1));
        if (nextPage !== currentPage) onPageChange(nextPage);
    }

    return (
        <div className={twMerge("flex flex-wrap items-center justify-between gap-4", className)}>
            <div className="flex items-center gap-3 text-sm text-slate-700">
                <button
                    type="button"
                    aria-label="Página anterior"
                    disabled={currentPage === 0}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-emerald-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <label className="flex items-center gap-2">
                    <span>Página</span>
                    <input
                        type="number"
                        aria-label="Número da página"
                        min={1}
                        max={totalPages}
                        value={pageInput}
                        onChange={(event) => setPageInput(event.target.value)}
                        onBlur={commitPage}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                commitPage();
                            }
                        }}
                        className="h-8 w-12 rounded border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-emerald-700"
                    />
                    <span>de {totalPages}</span>
                </label>
                <button
                    type="button"
                    aria-label="Próxima página"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-emerald-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
            {showResultsCount && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                    <span>Exibindo</span>
                    <select
                        aria-label="Itens por página"
                        value={pageSize}
                        onChange={(event) => onPageSizeChange?.(Number(event.target.value))}
                        className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700"
                    >
                        {pageSizeOptions.map((option) => (
                            <option key={option} value={option}>{option} itens</option>
                        ))}
                    </select>
                    <span>de <strong className="font-semibold text-slate-900">{totalItems}</strong> resultados</span>
                </div>
            )}
        </div>
    );
}
