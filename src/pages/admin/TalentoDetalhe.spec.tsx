import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { profilesApi } from "@/features/profiles/api/profiles.api";
import TalentoDetalhe from "./TalentoDetalhe";
import toast from "react-hot-toast";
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

    it("deve limitar o Sobre e cada URL nos Dados Básicos, com contador apenas no TEXT", async () => {
        renderProfile({ id: "recurso-limites", name: "Recurso de teste", status: "ACTIVE" });
        await screen.findByRole("heading", { name: "Recurso de teste" });

        const textboxes = screen.getAllByRole("textbox");
        const about = textboxes[0];
        const linkedin = screen.getByLabelText("LinkedIn");
        const github = screen.getByLabelText("GitHub");

        expect(about).toHaveAttribute("maxLength", "1000");
        expect(screen.getByText("0/1000")).toBeInTheDocument();
        expect(linkedin).toHaveAttribute("maxLength", "2048");
        expect(github).toHaveAttribute("maxLength", "2048");
        expect(screen.queryByText("0/2048")).not.toBeInTheDocument();

        fireEvent.change(linkedin, { target: { value: "l".repeat(2100) } });
        expect(linkedin).toHaveValue("l".repeat(2048));
    });

    it("deve limitar matrícula e observações aos valores definidos", async () => {
        const user = userEvent.setup();
        renderProfile({
            id: "recurso-limites",
            name: "Recurso de teste",
            status: "ACTIVE",
            registrationStatus: "RELEASED",
        });
        await screen.findByRole("heading", { name: "Recurso de teste" });
        await user.click(screen.getByRole("button", { name: "Informações do Recurso" }));

        const registrationNumbers = screen.getAllByLabelText("Nº da Matrícula");
        expect(registrationNumbers).toHaveLength(1);
        expect(registrationNumbers[0]).toHaveAttribute("maxLength", "20");
        expect(screen.queryByText("0/20")).not.toBeInTheDocument();

        const registrationNotes = screen.getByLabelText("Observações da Matrícula");
        expect(registrationNotes).toHaveAttribute("maxLength", "500");
        expect(screen.getByText("0/500")).toBeInTheDocument();
    });

    it("deve limitar dados de projeto e proposta, exibindo contador somente nas observações", async () => {
        const user = userEvent.setup();
        renderProfile({
            id: "recurso-limites",
            name: "Recurso de teste",
            status: "ACTIVE",
            registrationStatus: "NOT_REQUIRED",
        });
        await screen.findByRole("heading", { name: "Recurso de teste" });
        await user.click(screen.getByRole("button", { name: "Informações do Recurso" }));

        const contractingArea = screen.getByLabelText("Área Contratante");
        const costCenter = screen.getByLabelText("Centro de Custo");
        const proposalNumber = screen.getByLabelText("Número da Proposta Técnica");
        const proposalNotes = screen.getByLabelText("Observações");

        expect(contractingArea).toHaveAttribute("maxLength", "100");
        expect(costCenter).toHaveAttribute("maxLength", "50");
        expect(proposalNumber).toHaveAttribute("maxLength", "30");
        expect(screen.queryByText("0/100")).not.toBeInTheDocument();
        expect(screen.queryByText("0/50")).not.toBeInTheDocument();
        expect(screen.queryByText("0/30")).not.toBeInTheDocument();
        expect(proposalNotes).toHaveAttribute("maxLength", "1000");
        expect(screen.getByText("0/1000")).toBeInTheDocument();
    });

    it("deve salvar os campos corporativos vazios por serem opcionais", async () => {
        const user = userEvent.setup();
        renderProfile({ id: "recurso-1", name: "Recurso de teste", status: "ACTIVE", registrationStatus: "RELEASED" });
        await screen.findByRole("heading", { name: "Recurso de teste" });
        const save = screen.getByRole("button", { name: "Salvar alterações" });
        expect(save).toBeEnabled();
        await user.click(save);
        await waitFor(() => expect(profilesApi.updateProfile).toHaveBeenCalledWith("recurso-1", expect.objectContaining({ registrationStatus: "RELEASED", status: "ACTIVE" })));
        expect(toast).not.toHaveBeenCalled();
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

    it("deve bloquear a edição do recurso inativo e reativá-lo pelo status ACTIVE", async () => {
        const inactiveProfile: UserProfile = {
            id: "recurso-inativo",
            name: "Recurso inativo",
            status: "INACTIVE",
            registrationStatus: "NOT_REQUIRED",
        };
        const activeProfile: UserProfile = { ...inactiveProfile, status: "ACTIVE" };
        vi.mocked(profilesApi.getProfileById)
            .mockResolvedValueOnce(inactiveProfile)
            .mockResolvedValue(activeProfile);
        vi.mocked(profilesApi.updateProfile).mockResolvedValue(activeProfile);

        const user = userEvent.setup();
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={["/admin/talentos/recurso-inativo"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/admin/talentos/:id" element={<TalentoDetalhe />} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        expect(await screen.findByRole("heading", { name: "Recurso inativo" })).toBeInTheDocument();
        expect(screen.getByLabelText("LinkedIn")).toBeDisabled();
        expect(screen.queryByRole("button", { name: "Salvar alterações" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Reativar" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Informações do Recurso" }));
        expect(screen.getByLabelText("Status da Matrícula")).toBeDisabled();

        await user.click(screen.getByRole("button", { name: "Reativar" }));
        await waitFor(() => {
            expect(profilesApi.updateProfile).toHaveBeenCalledWith(
                "recurso-inativo",
                { status: "ACTIVE" },
            );
        });

        expect(await screen.findByRole("button", { name: "Salvar alterações" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Reativar" })).not.toBeInTheDocument();
        expect(toast.success).toHaveBeenCalledWith("Recurso reativado com sucesso.");

        await user.click(screen.getByRole("button", { name: "Dados Básicos" }));
        expect(screen.getByLabelText("LinkedIn")).toBeEnabled();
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
