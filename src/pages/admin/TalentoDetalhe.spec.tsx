import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { profilesApi } from "@/features/profiles/api/profiles.api";
import TalentoDetalhe from "./TalentoDetalhe";
import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import type { UserProfile } from "@/features/profiles/types/profile";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/features/projects/api/projects.api", () => ({ projectsApi: { getActive: vi.fn().mockResolvedValue({ content: [] }) } }));
vi.mock("@/features/squads/api/squads.api", () => ({ squadsApi: { getActive: vi.fn().mockResolvedValue({ content: [] }) } }));

vi.mock("@/features/profiles/api/profiles.api", () => ({
    profilesApi: { getProfileById: vi.fn(), updateProfile: vi.fn(), listEquipments: vi.fn().mockResolvedValue([]) },
}));

function renderProfile(profile: UserProfile) {
    vi.mocked(profilesApi.getProfileById).mockResolvedValue(profile);
    vi.mocked(profilesApi.updateProfile).mockResolvedValue(profile);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={["/admin/talentos/recurso-1"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes><Route path="/admin/talentos/:id" element={<TalentoDetalhe />} /></Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

describe("Edição de recurso sem aprovação manual", () => {
    beforeEach(() => vi.clearAllMocks());

    it("deve mostrar todas as pendências na aba correta e deixar de exigir campos que ficam ocultos", async () => {
        const user = userEvent.setup();
        renderProfile({ id: "recurso-1", name: "Recurso de teste", status: "ACTIVE", registrationStatus: "RELEASED" });
        await screen.findByRole("heading", { name: "Recurso de teste" });
        const save = screen.getByRole("button", { name: "Salvar alterações" });
        expect(save).toBeEnabled();
        await user.click(save);
        for (const message of ["Informe a Área Contratante.", "Informe o Centro de Custo.", "Informe a Data de Entrada no Projeto.", "Informe se o recurso é Billable.", "Informe se o Onboarding Porto foi realizado.", "Selecione o Status da Proposta Técnica.", "Informe o Número da Proposta Técnica.", "Informe a Data do Envio da Proposta Técnica.", "Informe as Observações da Proposta Técnica."]) {
            expect(await screen.findByText(message)).toBeVisible();
        }
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(profilesApi.updateProfile).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.getByLabelText("Área Contratante *")).toHaveFocus());
        await user.type(screen.getByLabelText("Área Contratante *"), "Tecnologia");
        expect(screen.queryByText("Informe a Área Contratante.")).not.toBeInTheDocument();
        expect(screen.getByText("Informe o Centro de Custo.")).toBeVisible();
        await user.selectOptions(screen.getByLabelText("Status da Matrícula"), "NOT_REQUIRED");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await waitFor(() => expect(profilesApi.updateProfile).toHaveBeenCalledWith("recurso-1", expect.objectContaining({ registrationStatus: "NOT_REQUIRED", status: "ACTIVE" })));
    });

    it("deve aceitar Não nos campos obrigatórios de sim/não e salvar sem exigir os opcionais de matrícula", async () => {
        const user = userEvent.setup();
        renderProfile({
            id: "recurso-1", name: "Recurso de teste", status: "ACTIVE", registrationStatus: "RELEASED",
            contractingArea: "TI", costCenter: "123", projectEntryDate: "2026-12-02", billable: false, portoOnboarding: false,
            technicalProposalStatus: "SIGNED", technicalProposalNumber: "123", technicalProposalSentAt: "2026-12-01", technicalProposalNotes: "Assinada",
        });
        await screen.findByRole("heading", { name: "Recurso de teste" });
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await waitFor(() => expect(profilesApi.updateProfile).toHaveBeenCalledWith("recurso-1", expect.objectContaining({ billable: false, portoOnboarding: false })));
        expect(toast).not.toHaveBeenCalled();
    });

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
