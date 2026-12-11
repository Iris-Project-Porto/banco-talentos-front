import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MatchResources } from "./ResourceMatch";
import { vagasApi } from "../../api/vagas.api";
import type { Match } from "../../types/types";
import toast from "react-hot-toast";

vi.mock("../../api/vagas.api", () => ({
    vagasApi: {
        getSquads: vi.fn(),
        getMatches: vi.fn(),
    },
}));

vi.mock("react-hot-toast", () => ({
    default: vi.fn(),
}));

function renderWithClient(ui: React.ReactElement) {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
        },
    });
    return render(
        <QueryClientProvider client={queryClient}>
            {ui}
        </QueryClientProvider>
    );
}

const availableMatch: Match = {
    id: "rec-1",
    name: "Lucas Silveira",
    description: "Senior Frontend",
    squadName: "Squad Pagamentos",
    rankingScore: 1,
    matchScore: 95,
    availability: "available",
    mainSkills: [{ name: "React", contributionPercent: 50 }],
};

const allocatedMatch: Match = {
    id: "rec-2",
    name: "Roberto Mendes",
    description: "Senior Backend",
    squadName: "Squad Checkout",
    rankingScore: 2,
    matchScore: 90,
    availability: "allocated",
    mainSkills: [{ name: "Node.js", contributionPercent: 40 }],
};

describe("MatchResources Component", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(vagasApi.getSquads).mockResolvedValue({
            content: [{ id: "sq-1", name: "Squad Pagamentos" }],
            totalElements: 1,
            totalPages: 1,
            number: 0,
            size: 100,
        } as never);
        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [availableMatch, allocatedMatch],
            totalElements: 2,
            totalPages: 1,
            number: 0,
            size: 5,
        } as never);
    });

    it("deve acionar onBack ao clicar no botão Voltar", async () => {
        const handleBack = vi.fn();
        const user = userEvent.setup();

        renderWithClient(<MatchResources onBack={handleBack} />);

        await user.click(await screen.findByRole("button", { name: "Voltar" }));

        expect(handleBack).toHaveBeenCalledTimes(1);
    });

    it("deve manter o botão habilitado sem seleção e exibir toast informativo ao avançar", async () => {
        const handleProceed = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <MatchResources
                vagaId="vaga-1"
                selectedMatches={[]}
                onProceedToAllocation={handleProceed}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole("button", { name: /Avançar para Alocação/i })).toBeInTheDocument();
        });

        expect(screen.queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
        const proceedButton = await screen.findByRole("button", { name: /Avançar para Alocação/i });
        expect(proceedButton).toBeEnabled();
        expect(screen.getByText("Nenhum recurso selecionado para alocação")).toBeInTheDocument();

        await user.click(proceedButton);

        expect(toast).toHaveBeenCalledWith(
            "Preencha os campos obrigatórios e revise os dados destacados.",
            { icon: "ℹ️" }
        );
        expect(handleProceed).not.toHaveBeenCalled();
    });

    it("deve exibir toast informativo e não avançar se houver um recurso alocado entre os selecionados", async () => {
        const handleProceed = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <MatchResources
                vagaId="vaga-1"
                selectedMatches={[availableMatch, allocatedMatch]}
                onProceedToAllocation={handleProceed}
            />
        );

        await waitFor(() => {
            expect(screen.getByText("2 recursos selecionados para alocação")).toBeInTheDocument();
        });

        const proceedButton = screen.getByRole("button", { name: /Avançar para Alocação/i });
        expect(proceedButton).toBeEnabled();

        await user.click(proceedButton);

        expect(toast).toHaveBeenCalledWith(
            "Preencha os campos obrigatórios e revise os dados destacados.",
            { icon: "ℹ️" }
        );
        expect(handleProceed).not.toHaveBeenCalled();
    });

    it("deve habilitar e acionar onProceedToAllocation ao clicar no FloatingActionButton com recurso disponível selecionado", async () => {
        const handleProceed = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <MatchResources
                vagaId="vaga-1"
                selectedMatches={[availableMatch]}
                onProceedToAllocation={handleProceed}
            />
        );

        await waitFor(() => {
            expect(screen.getByText("1 recurso selecionado para alocação")).toBeInTheDocument();
        });

        const proceedButton = screen.getByRole("button", { name: /Avançar para Alocação/i });
        expect(proceedButton).toBeEnabled();

        await user.click(proceedButton);
        expect(handleProceed).toHaveBeenCalledTimes(1);
    });
});
