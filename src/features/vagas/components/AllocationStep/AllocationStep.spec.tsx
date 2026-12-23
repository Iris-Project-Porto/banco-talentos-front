import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AllocationStep, type AllocationStepProps } from "./AllocationStep";
import type { Match } from "../../types/types";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

vi.mock("@/features/profiles", () => ({
    profilesApi: {
        getProfileById: vi.fn().mockImplementation((id: string) => {
            if (id === "mat-1") {
                return Promise.resolve({
                    id: "mat-1",
                    skills: [
                        { skill: { name: "React" } },
                        { skill: { name: "TypeScript" } },
                        { skill: { name: "GraphQL" } },
                        { skill: { name: "Docker" } },
                    ],
                });
            }
            return Promise.resolve({ id, skills: [] });
        }),
    },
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

const mockVaga: AllocationStepProps["vaga"] = {
    title: "Desenvolvedor Frontend Senior",
    projectName: "Iris Mobile",
    squadName: "Squad Pagamentos",
    experienceLevel: "SENIOR",
    modality: "REMOTO",
    estimatedAllocationWeeks: 24,
    recruiter: "Ana Souza",
    isUrgent: true,
    status: "ALLOCATING",
    skills: [
        { name: "React", type: "MANDATORY" },
        { name: "TypeScript", type: "MANDATORY" },
        { name: "Tailwind", type: "DESIRABLE" },
    ],
};

const mockMatches: Match[] = [
    {
        id: "mat-1",
        name: "Lucas Silveira",
        photoUrl: "https://example.com/lucas.jpg",
        description: "Senior Frontend",
        squadName: "Squad Pagamentos",
        rankingScore: 1,
        matchScore: 96,
        availability: "available",
        mainSkills: [
            { name: "React", contributionPercent: 50 },
            { name: "TypeScript", contributionPercent: 40 },
        ],
    },
    {
        id: "mat-2",
        name: "Mariana Costa",
        photoUrl: undefined,
        description: "Pleno Fullstack",
        squadName: "Squad Checkout",
        rankingScore: 2,
        matchScore: 88,
        availability: "available",
        mainSkills: [
            { name: "React", contributionPercent: 45 },
        ],
    },
];

describe("AllocationStep Component", () => {
    it("deve retornar para vagas ao clicar em fechar sem alocar", async () => {
        const onReturnToVagas = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={vi.fn()}
                onReturnToVagas={onReturnToVagas}
            />
        );

        await user.click(screen.getByRole("button", { name: /Fechar Vaga sem Alocar/i }));

        expect(onReturnToVagas).toHaveBeenCalledOnce();
    });

    it("deve permitir confirmar sem seleção e orientar a escolha do candidato", async () => {
        const onConfirm = vi.fn();
        const user = userEvent.setup();
        renderWithClient(<AllocationStep vaga={mockVaga} selectedMatches={mockMatches} onConfirm={onConfirm} />);
        const confirm = screen.getByRole("button", { name: "Confirmar Alocação do Recurso" });
        expect(confirm).toBeEnabled();
        await user.click(confirm);
        expect(screen.getByText("Selecione um candidato para alocação.")).toBeVisible();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onConfirm).not.toHaveBeenCalled();
        await user.click(screen.getByRole("radio", { name: "Selecionar Lucas Silveira" }));
        expect(screen.queryByText("Selecione um candidato para alocação.")).not.toBeInTheDocument();
    });
    it("deve renderizar o resumo da vaga com todas as informações", () => {
        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByText("Resumo da Vaga")).toBeInTheDocument();
        expect(screen.getByText("Desenvolvedor Frontend Senior")).toBeInTheDocument();
        expect(screen.getByText(/Em Alocação/i)).toBeInTheDocument();
        expect(screen.getByText(/Urgente/i)).toBeInTheDocument();

        expect(screen.getByText("Iris Mobile")).toBeInTheDocument();
        expect(screen.getByText("Squad Pagamentos")).toBeInTheDocument();
        expect(screen.getByText("Sênior")).toBeInTheDocument();
        expect(screen.getByText("Remoto")).toBeInTheDocument();
        expect(screen.getByText("24 semanas")).toBeInTheDocument();
        expect(screen.getByText("Ana Souza")).toBeInTheDocument();
        expect(screen.getByText("React, TypeScript")).toBeInTheDocument();
    });

    it("deve renderizar mensagem de lista vazia quando não houver recursos selecionados", () => {
        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={[]}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByText(/Nenhum recurso selecionado para alocação/i)).toBeInTheDocument();
        const confirmBtn = screen.getByRole("button", { name: /Confirmar Alocação/i });
        expect(confirmBtn).toBeDisabled();
    });

    it("deve renderizar os cards dos recursos selecionados com scores e inputs", () => {
        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByText("Lucas Silveira")).toBeInTheDocument();
        expect(screen.getByText("96% Match")).toBeInTheDocument();
        expect(screen.getByText("Mariana Costa")).toBeInTheDocument();
        expect(screen.getByText("88% Match")).toBeInTheDocument();

        const dateInputs = screen.getAllByLabelText(/Data Início/i);
        expect(dateInputs).toHaveLength(2);

        const roleInputs = screen.getAllByLabelText("Cargo/função");
        expect(roleInputs).toHaveLength(2);

        expect(screen.queryByLabelText(/Dedicação/i)).not.toBeInTheDocument();
    });

    it("deve limitar cargo/função a 100 caracteres sem contador", () => {
        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={[mockMatches[0]]}
                onConfirm={vi.fn()}
            />
        );

        const role = screen.getByLabelText("Cargo/função");
        expect(role).toHaveAttribute("maxLength", "100");
        expect(screen.queryByText("0/100")).not.toBeInTheDocument();

        fireEvent.change(role, { target: { value: "C".repeat(120) } });
        expect(role).toHaveValue("C".repeat(100));
    });

    it("não deve renderizar o botão Voltar", () => {
        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
    });

    it("deve acionar onBack ao clicar no botão Voltar", async () => {
        const onBack = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={vi.fn()}
                onBack={onBack}
            />
        );

        await user.click(screen.getByRole("button", { name: "Voltar" }));

        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it("deve exigir a seleção de 1 candidato entre múltiplos finalistas e disparar onConfirm apenas com ele", async () => {
        const handleConfirm = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={mockMatches}
                onConfirm={handleConfirm}
            />
        );

        const initialConfirmBtn = screen.getByRole("button", { name: "Confirmar Alocação do Recurso" });
        expect(initialConfirmBtn).toBeEnabled();

        const roleInputs = screen.getAllByLabelText("Cargo/função");
        await user.clear(roleInputs[1]);
        await user.type(roleInputs[1], "Dev Fullstack Lead");

        const dateInputs = screen.getAllByLabelText(/Data Início/i);
        fireEvent.change(dateInputs[1], { target: { value: "2026-12-01" } });

        const radioMariana = screen.getByRole("radio", { name: "Selecionar Mariana Costa" });
        await user.click(radioMariana);

        const confirmBtn = screen.getByRole("button", { name: "Confirmar Alocação de Mariana" });
        expect(confirmBtn).toBeEnabled();
        await user.click(confirmBtn);

        expect(handleConfirm).toHaveBeenCalledTimes(1);
        const result = handleConfirm.mock.calls[0][0];
        expect(result).toMatchObject({
            resourceId: "mat-2",
            resourceName: "Mariana Costa",
            startDate: "2026-12-01",
            role: "Dev Fullstack Lead",
        });
    });

    it("deve pré-selecionar automaticamente quando houver apenas 1 candidato selecionado", async () => {
        const handleConfirm = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={[mockMatches[0]]}
                onConfirm={handleConfirm}
            />
        );

        const radioLucas = screen.getByRole("radio", { name: "Selecionar Lucas Silveira" });
        expect(radioLucas).toBeChecked();

        const confirmBtn = screen.getByRole("button", { name: "Confirmar Alocação de Lucas" });
        expect(confirmBtn).toBeEnabled();
        await user.click(confirmBtn);

        expect(handleConfirm).toHaveBeenCalledTimes(1);
        expect(handleConfirm.mock.calls[0][0]).toMatchObject({
            resourceId: "mat-1",
            resourceName: "Lucas Silveira",
            role: "Senior Frontend",
        });
    });

    it("deve ordenar os cards de recursos por porcentagem de match em ordem decrescente", () => {
        const unorderedMatches: Match[] = [
            {
                id: "caique",
                name: "Caique Lima",
                description: "Backend Developer",
                matchScore: 25,
                rankingScore: 3,
                mainSkills: [],
            },
            {
                id: "diogo",
                name: "Diogo Carrasco",
                description: "Frontend",
                matchScore: 50,
                rankingScore: 2,
                mainSkills: [],
            },
            {
                id: "caio",
                name: "Caio do Prado Gaspar",
                description: "Java Consultant",
                matchScore: 68,
                rankingScore: 1,
                mainSkills: [],
            },
        ];

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={unorderedMatches}
                onConfirm={vi.fn()}
            />
        );

        const names = screen.getAllByRole("heading", { level: 4 }).map((el) => el.textContent);
        expect(names).toEqual([
            "Caio do Prado Gaspar",
            "Diogo Carrasco",
            "Caique Lima",
        ]);
    });

    it("deve exibir erro e impedir confirmação quando cargo/função ou data estiverem vazios", async () => {
        const handleConfirm = vi.fn();
        const user = userEvent.setup();

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={[mockMatches[0]]}
                onConfirm={handleConfirm}
            />
        );

        const roleInput = screen.getByLabelText("Cargo/função");
        await user.clear(roleInput);

        const dateInput = screen.getByLabelText(/Data Início/i);
        fireEvent.change(dateInput, { target: { value: "" } });

        await user.click(screen.getByRole("button", { name: "Confirmar Alocação de Lucas" }));

        expect(screen.getByText("Informe a data de início")).toBeInTheDocument();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(screen.getByText("Informe o cargo/função")).toBeInTheDocument();
        expect(handleConfirm).not.toHaveBeenCalled();
    });

    it("deve impedir confirmação se o cargo/função carregado exceder 100 caracteres", async () => {
        const handleConfirm = vi.fn();
        const user = userEvent.setup();
        const overLimitMatch = { ...mockMatches[0], description: "C".repeat(101) };

        renderWithClient(
            <AllocationStep
                vaga={mockVaga}
                selectedMatches={[overLimitMatch]}
                onConfirm={handleConfirm}
            />
        );

        await user.click(screen.getByRole("button", { name: "Confirmar Alocação de Lucas" }));

        expect(screen.getByText("Cargo/função deve ter no máximo 100 caracteres")).toBeInTheDocument();
        expect(handleConfirm).not.toHaveBeenCalled();
    });

    describe("RN02 - Restrição de Seleção por Disponibilidade na Alocação", () => {
        const allocatedMatch: Match = {
            id: "mat-alloc",
            name: "Roberto Mendes",
            photoUrl: undefined,
            description: "Senior Backend",
            squadName: "Squad Pagamentos",
            rankingScore: 1,
            matchScore: 92,
            availability: "allocated",
            mainSkills: [],
        };

        const availableMatch: Match = {
            id: "mat-avail",
            name: "Lucas Silveira",
            photoUrl: undefined,
            description: "Senior Frontend",
            squadName: "Squad Checkout",
            rankingScore: 2,
            matchScore: 89,
            availability: "available",
            mainSkills: [],
        };

        it("deve desativar a ação de seleção (radio/card) para recurso em projeto (RN02)", async () => {
            const handleConfirm = vi.fn();
            const user = userEvent.setup();

            renderWithClient(
                <AllocationStep
                    vaga={mockVaga}
                    selectedMatches={[allocatedMatch, availableMatch]}
                    onConfirm={handleConfirm}
                />
            );

            const allocRadio = screen.getByRole("radio", { name: /Roberto Mendes está em projeto/i });
            const availRadio = screen.getByRole("radio", { name: /Selecionar Lucas Silveira/i });

            expect(allocRadio).toBeDisabled();
            expect(availRadio).toBeEnabled();
            expect(screen.getByText("Indisponível (Em projeto)")).toBeInTheDocument();

            // Clicar no radio desativado não deve selecioná-lo
            await user.click(allocRadio);
            expect(allocRadio).not.toBeChecked();

            // Clicar no recurso disponível deve selecioná-lo
            await user.click(availRadio);
            expect(availRadio).toBeChecked();
            expect(screen.getByRole("button", { name: /Confirmar Alocação de Lucas/i })).toBeEnabled();
        });

        it("não deve auto-selecionar candidato único se ele estiver em projeto (RN02)", () => {
            renderWithClient(
                <AllocationStep
                    vaga={mockVaga}
                    selectedMatches={[allocatedMatch]}
                    onConfirm={vi.fn()}
                />
            );

            const radio = screen.getByRole("radio", { name: /Roberto Mendes está em projeto/i });
            expect(radio).toBeDisabled();
            expect(radio).not.toBeChecked();

            const confirmBtn = screen.getByRole("button", { name: /Confirmar Alocação do Recurso/i });
            expect(confirmBtn).toBeDisabled();
        });

        it("deve carregar e exibir todas as skills do candidato vindas do perfil", async () => {
            renderWithClient(
                <AllocationStep
                    vaga={mockVaga}
                    selectedMatches={mockMatches}
                    onConfirm={vi.fn()}
                />
            );

            await waitFor(() => {
                expect(screen.getByText("GraphQL")).toBeInTheDocument();
                expect(screen.getByText("Docker")).toBeInTheDocument();
            });
        });

        it("deve aplicar a cor correta no percentual de match conforme as faixas (vermelho, amarelo e verde)", () => {
            const matchesByRange: Match[] = [
                { ...mockMatches[0], id: "low-1", name: "Candidato Baixo", matchScore: 25, rankingScore: 3 },
                { ...mockMatches[0], id: "mid-1", name: "Candidato Médio", matchScore: 50, rankingScore: 2 },
                { ...mockMatches[0], id: "high-1", name: "Candidato Alto", matchScore: 85, rankingScore: 1 },
            ];

            renderWithClient(
                <AllocationStep
                    vaga={mockVaga}
                    selectedMatches={matchesByRange}
                    onConfirm={vi.fn()}
                />
            );

            expect(screen.getByText("25% Match")).toHaveClass("text-red-500");
            expect(screen.getByText("50% Match")).toHaveClass("text-yellow-500");
            expect(screen.getByText("85% Match")).toHaveClass("text-emerald-500");
        });

        it("deve destacar em verde as skills do candidato relacionadas à vaga e manter as demais no formato padrão", async () => {
            renderWithClient(
                <AllocationStep
                    vaga={mockVaga}
                    selectedMatches={[mockMatches[0]]}
                    onConfirm={vi.fn()}
                />
            );

            await waitFor(() => {
                expect(screen.getByText("GraphQL")).toBeInTheDocument();
            });

            // "React" está em mockVaga.skills -> deve ficar destacada em verde e aparecer primeiro
            const reactTag = screen.getByText("React");
            expect(reactTag).toHaveClass("bg-emerald-50", "text-emerald-700", "border-emerald-200");

            // "GraphQL" e "Docker" não estão em mockVaga.skills -> mantêm o formato padrão de Tag
            const graphqlTag = screen.getByText("GraphQL");
            expect(graphqlTag).toHaveClass("bg-slate-100", "text-slate-600");

            // Verifica que "React" aparece antes de "GraphQL" no container de skills
            const skillsContainer = reactTag.parentElement!;
            const skillLabels = Array.from(skillsContainer.children).map((el) => el.textContent);
            expect(skillLabels.indexOf("React")).toBeLessThan(skillLabels.indexOf("GraphQL"));
        });
    });
});

