import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RecursosList } from "./RecursosList";
import { useRecursosList } from "../../hooks/useRecursosList";
import { EMPTY_PROFILE_FILTERS } from "../../types/profileFilters";
import { profilesApi } from "@/features/profiles";

vi.mock("../../hooks/useRecursosList", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../../hooks/useRecursosList")>();
    return {
        ...actual,
        useRecursosList: vi.fn(),
    };
});

vi.mock("@/features/profiles", async () => {
    const actual = await vi.importActual<typeof import("@/features/profiles")>("@/features/profiles");
    return {
        ...actual,
        PersonCard: ({
            name,
            isActive,
            onDeactivate,
        }: {
            name: string;
            isActive: boolean;
            onDeactivate?: () => void;
        }) => (
            <div>
                {name}
                {isActive && onDeactivate && (
                    <button type="button" aria-label={`Inativar ${name}`} onClick={onDeactivate}>
                        Inativar
                    </button>
                )}
            </div>
        ),
        profilesApi: {
            ...actual.profilesApi,
            deactivateProfile: vi.fn(),
        },
    };
});

describe("Componente RecursosList", () => {
    const baseReturn = {
        viewActive: true,
        setViewActive: vi.fn(),
        filters: { ...EMPTY_PROFILE_FILTERS },
        setFilter: vi.fn(),
        setStatusTab: vi.fn(),
        applyFilters: vi.fn(),
        clearFilters: vi.fn(),
        page: 0,
        setPage: vi.fn(),
        profiles: [],
        totalElements: 0,
        totalPages: 1,
        isLoading: false,
        isError: false,
        skillParam: "",
        clearSkillFilter: vi.fn(),
        projects: [],
    };

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(profilesApi.deactivateProfile).mockResolvedValue({ status: "INACTIVE" } as never);
    });

    function renderList() {
        const queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        });
        return render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter>
                    <RecursosList />
                </MemoryRouter>
            </QueryClientProvider>,
        );
    }

    it("deve renderizar o texto de carregamento quando isLoading for true", () => {
        vi.mocked(useRecursosList).mockReturnValue({ ...baseReturn, isLoading: true } as never);

        renderList();
        expect(screen.getByText("Carregando...")).toBeInTheDocument();
    });

    it("deve alternar entre recursos ativos e inativos", () => {
        const setViewActive = vi.fn();
        vi.mocked(useRecursosList).mockReturnValue({ ...baseReturn, setViewActive } as never);

        renderList();

        fireEvent.click(screen.getByRole("button", { name: "Inativos / Histórico" }));
        expect(setViewActive).toHaveBeenCalledWith(false);

        fireEvent.click(screen.getByRole("button", { name: "Ativos" }));
        expect(setViewActive).toHaveBeenCalledWith(true);
    });

    it("deve exibir mensagem de erro quando isError for true", () => {
        vi.mocked(useRecursosList).mockReturnValue({ ...baseReturn, isError: true } as never);

        renderList();
        expect(screen.getByText("Não foi possível carregar os recursos.")).toBeInTheDocument();
    });

    it("deve exibir a mensagem de lista vazia quando nenhum talento for encontrado", () => {
        vi.mocked(useRecursosList).mockReturnValue({ ...baseReturn, totalElements: 0 } as never);

        renderList();
        expect(screen.getByText("Nenhum talento encontrado.")).toBeInTheDocument();
        expect(screen.getByText(/0 pessoas/i)).toBeInTheDocument();
    });

    it("deve renderizar a grelha de talentos e o total de pessoas", () => {
        vi.mocked(useRecursosList).mockReturnValue({
            ...baseReturn,
            totalElements: 2,
            profiles: [
                { id: "1", name: "João Silva", email: "joao@vilt-group.com", status: "ACTIVE" },
                { id: "2", name: "Maria Souza", email: "maria@vilt-group.com", status: "ACTIVE" },
            ],
        } as never);

        renderList();
        expect(screen.getByText("João Silva")).toBeInTheDocument();
        expect(screen.getByText("Maria Souza")).toBeInTheDocument();
        expect(screen.getByText(/2 pessoas/i)).toBeInTheDocument();
    });

    it("deve exibir o chip de skill e limpar filtros ao clicar no ×", () => {
        const clearFilters = vi.fn();
        vi.mocked(useRecursosList).mockReturnValue({
            ...baseReturn,
            skillParam: "React",
            clearFilters,
        } as never);

        renderList();
        expect(screen.getByText("Skill: React")).toBeInTheDocument();

        fireEvent.click(screen.getByTitle("Remover filtro"));
        expect(clearFilters).toHaveBeenCalled();
    });

    it("deve solicitar confirmação e inativar o perfil pela API", async () => {
        vi.mocked(useRecursosList).mockReturnValue({
            ...baseReturn,
            profiles: [{ id: "1", name: "João Silva", status: "ACTIVE" }],
        } as never);

        renderList();

        fireEvent.click(screen.getByRole("button", { name: "Inativar João Silva" }));
        expect(screen.getByText("Deseja realmente inativar João Silva?")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Inativar perfil" }));

        await waitFor(() => {
            expect(profilesApi.deactivateProfile).toHaveBeenCalledWith("1");
        });
        await waitFor(() => {
            expect(screen.queryByText("Deseja realmente inativar João Silva?")).not.toBeInTheDocument();
        });
    });
});
