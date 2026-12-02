import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { profilesApi } from "@/features/profiles/api/profiles.api";
import TalentoDetalhe from "./TalentoDetalhe";

vi.mock("@/features/profiles/api/profiles.api", () => ({
    profilesApi: { getProfileById: vi.fn(), updateProfile: vi.fn() },
}));

describe("Edição de recurso sem aprovação manual", () => {
    beforeEach(() => vi.clearAllMocks());

    it.each(["ACTIVE", "PENDING"])("deve salvar o perfil %s sem ativá-lo e voltar para Recursos", async (status) => {
        const profile = {
            id: "recurso-1", name: "Recurso de teste", status,
            resourceStatus: "AVAILABLE", registrationStatus: "NOT_REQUIRED",
        };
        vi.mocked(profilesApi.getProfileById).mockResolvedValue(profile);
        vi.mocked(profilesApi.updateProfile).mockResolvedValue(profile);
        const user = userEvent.setup();
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={["/admin/talentos/recurso-1"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/admin/talentos/:id" element={<TalentoDetalhe />} />
                        <Route path="/admin/talentos" element={<h1>Recursos</h1>} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        expect(await screen.findByRole("heading", { name: "Recurso de teste" })).toBeInTheDocument();
        expect(screen.getByText("Disponível")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Ativar/i })).not.toBeInTheDocument();
        const saveButton = screen.getByRole("button", { name: "Salvar alterações" });
        await user.click(saveButton);
        await waitFor(() => {
            expect(profilesApi.updateProfile).toHaveBeenCalledTimes(1);
            expect(profilesApi.updateProfile).toHaveBeenCalledWith("recurso-1", expect.objectContaining({ status }));
        });
        await waitFor(() => expect(saveButton).toBeEnabled());
        expect(screen.getByRole("heading", { name: "Recurso de teste" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Informações do Recurso" }));
        expect(screen.getByText("Matrícula e Status Geral")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Ativar/i })).not.toBeInTheDocument();

        await user.click(screen.getByRole("link", { name: "Voltar" }));
        expect(await screen.findByRole("heading", { name: "Recursos" })).toBeInTheDocument();
    });

    it("deve exibir a tag Alocado ao lado do nome quando resourceStatus for ALLOCATED", async () => {
        const profile = {
            id: "recurso-2",
            name: "Aldilane Santos Silva",
            status: "ACTIVE",
            resourceStatus: "ALLOCATED",
            registrationStatus: "NOT_REQUIRED",
        };
        vi.mocked(profilesApi.getProfileById).mockResolvedValue(profile);
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

        render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={["/admin/talentos/recurso-2"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/admin/talentos/:id" element={<TalentoDetalhe />} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        expect(await screen.findByRole("heading", { name: "Aldilane Santos Silva" })).toBeInTheDocument();
        expect(screen.getByText("Alocado")).toBeInTheDocument();
    });
});
