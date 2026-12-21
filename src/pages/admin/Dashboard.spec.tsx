import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { profilesApi } from "@/features/profiles/api/profiles.api";
import { projectsApi } from "@/features/projects/api/projects.api";
import { vagasApi } from "@/features/vagas/api/vagas.api";
import { RecursosList } from "@/features/recursos/components/RecursosList/RecursosList";
import type { UserProfile } from "@/features/profiles";
import Dashboard from "./Dashboard";

vi.mock("@/features/profiles/api/profiles.api", () => ({
    profilesApi: {
        getDashboard: vi.fn(),
        getAllProfiles: vi.fn(),
        getAtivos: vi.fn(),
    },
}));
vi.mock("@/features/projects/api/projects.api", () => ({
    projectsApi: { getActive: vi.fn() },
}));
vi.mock("@/features/vagas/api/vagas.api", () => ({
    vagasApi: { getActive: vi.fn() },
}));

describe("Atalho de recursos disponíveis no Dashboard", () => {
    it("deve abrir Recursos com Disponível selecionado e manter a aba após limpar os filtros", async () => {
        const profiles: UserProfile[] = [
            { id: "1", name: "Carlos Ramos", status: "ACTIVE", resourceStatus: "AVAILABLE", allocationStatus: "Disponível (Bench)" },
            { id: "2", name: "Ana Costa", status: "ACTIVE", resourceStatus: "ALLOCATED" },
            { id: "3", name: "Rui Santos", status: "ACTIVE", resourceStatus: "ALLOCATED", allocationStatus: "Alocado Integral (100%)" },
        ];
        const data = { content: profiles, totalElements: 3, totalPages: 1 };
        vi.mocked(profilesApi.getDashboard).mockResolvedValue({ total: 3, active: 3, pending: 0 });
        vi.mocked(profilesApi.getAllProfiles).mockResolvedValue(data);
        vi.mocked(profilesApi.getAtivos).mockResolvedValue(data);
        vi.mocked(projectsApi.getActive).mockResolvedValue({
            content: [], totalElements: 0, totalPages: 0, numberOfElements: 0,
            first: true, last: true, size: 200, number: 0, empty: true,
        });
        vi.mocked(vagasApi.getActive).mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
        const user = userEvent.setup();
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

        render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={["/admin/dashboard"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/admin/dashboard" element={<Dashboard />} />
                        <Route path="/admin/talentos" element={<RecursosList />} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        const recursosLink = await screen.findByRole("link", { name: /Recursos Disponíveis/i });
        expect(screen.queryByRole("link", { name: /Aguardando revisão/i })).not.toBeInTheDocument();
        expect(screen.queryByText("Situação Geral")).not.toBeInTheDocument();
        expect(screen.getByText("Por Nível")).toBeInTheDocument();
        expect(screen.getByText("Top Skills por Proficiência").closest(".w-full")).toBeInTheDocument();
        await user.click(recursosLink);

        expect(screen.getByDisplayValue("Disponível")).toBeInTheDocument();
        expect(await screen.findByText("Carlos Ramos")).toBeInTheDocument();
        expect(screen.getByText("1 pessoa no total")).toBeInTheDocument();
        expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
        expect(screen.queryByText("Rui Santos")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
        expect(screen.getByRole("tab", { name: "Disponível" })).toHaveAttribute("aria-selected", "true");
        expect(screen.getByDisplayValue("Disponível")).toBeInTheDocument();
        expect(screen.getByText("Carlos Ramos")).toBeInTheDocument();
        expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
        expect(screen.queryByText("Rui Santos")).not.toBeInTheDocument();
        expect(screen.getByText("1 pessoa no total")).toBeInTheDocument();
    });
});
