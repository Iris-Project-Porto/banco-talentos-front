import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import toast from "react-hot-toast";
import { profilesApi } from "@/features/profiles/api/profiles.api";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import MeuPerfilEditar from "./MeuPerfilEditar";

const authState = vi.hoisted(() => ({ hasProfile: false }));

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/features/auth", () => ({
    useAuth: () => ({ user: { hasProfile: authState.hasProfile }, markProfileCreated: vi.fn() }),
}));
vi.mock("@/features/profiles/api/profiles.api", () => ({
    profilesApi: { getMyProfile: vi.fn(), submitProfile: vi.fn(), updateMyProfile: vi.fn() },
}));
vi.mock("@/features/skills", () => ({
    skillsApi: { getActiveSkillsPublic: vi.fn().mockResolvedValue({ content: [{ id: "react", name: "React", type: "HARD", active: true }] }) },
}));

describe("Obrigatórios de Meu Perfil", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        authState.hasProfile = false;
        vi.mocked(profilesApi.submitProfile).mockResolvedValue({
            id: "profile-1",
            status: "ACTIVE",
            resourceStatus: "AVAILABLE",
        });
    });

    it("deve orientar entre abas, aceitar zero anos e salvar somente depois de corrigir todas as pendências", async () => {
        const user = userEvent.setup();
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        client.setQueryData(["profiles-catalog", ""], {
            content: [{ id: "profile-1", name: "Recurso", status: "INACTIVE", resourceStatus: "PENDING_REGISTRATION" }],
            totalPages: 1,
            totalElements: 1,
        });
        render(
            <QueryClientProvider client={client}>
                <MemoryRouter initialEntries={["/meu-perfil/editar"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/meu-perfil/editar" element={<MeuPerfilEditar />} />
                        <Route path="/meu-perfil" element={<h1>Meu perfil salvo</h1>} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );
        expect(screen.getByRole("button", { name: "Criar perfil" })).toBeEnabled();
        await user.click(screen.getByRole("button", { name: "Links" }));
        await user.click(screen.getByRole("button", { name: "Criar perfil" }));
        expect(screen.getByText("Área de atuação é obrigatória.")).toBeVisible();
        expect(screen.getByText("Anos de experiência é obrigatório.")).toBeVisible();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(profilesApi.submitProfile).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.getByLabelText("Senioridade *")).toHaveFocus());
        await user.selectOptions(screen.getByLabelText("Área de atuação *"), "Frontend");
        await user.selectOptions(screen.getByLabelText("Anos de experiência *"), "0");
        await user.selectOptions(screen.getByLabelText("Senioridade *"), "Pleno");
        expect(screen.queryByText("Área de atuação é obrigatória.")).not.toBeInTheDocument();
        expect(screen.queryByText("Anos de experiência é obrigatório.")).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Criar perfil" }));
        expect(screen.getByText("Adicione pelo menos uma hard skill.")).toBeVisible();
        const search = screen.getByPlaceholderText("Ex: React, Python, Docker...");
        await waitFor(() => expect(search).toHaveFocus());
        await user.type(search, "React");
        await user.click(await screen.findByRole("button", { name: "React" }));
        await user.click(screen.getByRole("button", { name: "+ Adicionar" }));
        expect(screen.queryByText("Adicione pelo menos uma hard skill.")).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Criar perfil" }));
        await waitFor(() => expect(profilesApi.submitProfile).toHaveBeenCalledWith(expect.objectContaining({
            area: "Frontend", experienceYears: 0, levelOverride: "Pleno", skills: [{ name: "React", type: "HARD", proficiencyLevel: 5 }],
        })));
        expect(await screen.findByRole("heading", { name: "Meu perfil salvo" })).toBeVisible();
        await waitFor(() => {
            const cached = client.getQueryData<{ content: Array<{ status?: string; resourceStatus?: string }> }>(["profiles-catalog", ""]);
            expect(cached?.content[0]?.status).toBe("ACTIVE");
            expect(cached?.content[0]?.resourceStatus).toBe("AVAILABLE");
        });
    });

    it("deve atualizar via PATCH quando já existe perfil sem área e ativar o recurso pendente", async () => {
        authState.hasProfile = true;
        vi.mocked(profilesApi.getMyProfile).mockResolvedValue({
            id: "profile-1",
            status: "INACTIVE",
            resourceStatus: "PENDING_REGISTRATION",
            area: "",
        });
        vi.mocked(profilesApi.updateMyProfile).mockResolvedValue({
            id: "profile-1",
            status: "ACTIVE",
            resourceStatus: "AVAILABLE",
        });

        const user = userEvent.setup();
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        client.setQueryData(["profiles-catalog", ""], {
            content: [{ id: "profile-1", name: "Recurso", status: "INACTIVE", resourceStatus: "PENDING_REGISTRATION" }],
            totalPages: 1,
            totalElements: 1,
        });
        render(
            <QueryClientProvider client={client}>
                <MemoryRouter initialEntries={["/meu-perfil/editar"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/meu-perfil/editar" element={<MeuPerfilEditar />} />
                        <Route path="/meu-perfil" element={<h1>Meu perfil salvo</h1>} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        await user.selectOptions(await screen.findByLabelText("Área de atuação *"), "Frontend");
        await user.selectOptions(screen.getByLabelText("Anos de experiência *"), "0");
        await user.selectOptions(screen.getByLabelText("Senioridade *"), "Pleno");
        await user.click(screen.getByRole("button", { name: "Skills" }));
        const search = screen.getByPlaceholderText("Ex: React, Python, Docker...");
        await user.type(search, "React");
        await user.click(await screen.findByRole("button", { name: "React" }));
        await user.click(screen.getByRole("button", { name: "+ Adicionar" }));
        await user.click(screen.getByRole("button", { name: "Criar perfil" }));

        await waitFor(() => expect(profilesApi.updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({
            area: "Frontend",
            skills: [{ name: "React", type: "HARD", proficiencyLevel: 5 }],
        })));
        expect(profilesApi.submitProfile).not.toHaveBeenCalled();
        await waitFor(() => {
            const cached = client.getQueryData<{ content: Array<{ status?: string; resourceStatus?: string }> }>(["profiles-catalog", ""]);
            expect(cached?.content[0]?.status).toBe("ACTIVE");
            expect(cached?.content[0]?.resourceStatus).toBe("AVAILABLE");
        });
    });

    it("deve truncar Sobre você no limite de 1000 e atualizar o contador", () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            <QueryClientProvider client={client}>
                <MemoryRouter initialEntries={["/meu-perfil/editar"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/meu-perfil/editar" element={<MeuPerfilEditar />} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );
        const about = screen.getByLabelText("Sobre você");

        fireEvent.change(about, { target: { value: "a".repeat(1100) } });

        expect(about).toHaveAttribute("maxLength", "1000");
        expect(about).toHaveValue("a".repeat(1000));
        expect(screen.getByText("1000/1000")).toBeInTheDocument();
    });

    it("deve truncar URLs em 2048 caracteres sem exibir contador", () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            <QueryClientProvider client={client}>
                <MemoryRouter initialEntries={["/meu-perfil/editar"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/meu-perfil/editar" element={<MeuPerfilEditar />} />
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>,
        );

        const photoUrl = screen.getByLabelText("URL da foto de perfil");
        expect(photoUrl).toHaveAttribute("maxLength", "2048");
        expect(screen.queryByText("0/2048")).not.toBeInTheDocument();
        fireEvent.change(photoUrl, { target: { value: "a".repeat(2100) } });
        expect(photoUrl).toHaveValue("a".repeat(2048));

        fireEvent.click(screen.getByRole("button", { name: "Links" }));
        const linkedin = screen.getByLabelText("LinkedIn");
        const github = screen.getByLabelText("GitHub");
        expect(linkedin).toHaveAttribute("maxLength", "2048");
        expect(github).toHaveAttribute("maxLength", "2048");
        expect(screen.queryByText("0/2048")).not.toBeInTheDocument();
        fireEvent.change(linkedin, { target: { value: "a".repeat(2100) } });
        expect(linkedin).toHaveValue("a".repeat(2048));
    });
});