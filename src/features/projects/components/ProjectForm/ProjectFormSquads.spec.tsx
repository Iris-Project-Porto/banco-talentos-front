import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { squadsApi } from "@/features/squads/api/squads.api";
import type { Squad } from "@/features/squads/types/types";
import type { Project } from "../../types/types";
import { ProjectForm } from "./ProjectForm";

vi.mock("@/features/squads/api/squads.api", () => ({
    squadsApi: { create: vi.fn(), getActive: vi.fn(), getInactive: vi.fn() },
}));
vi.mock("react-hot-toast", () => ({
    default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

const existingSquad: Squad = {
    id: "squad-1",
    name: "Squad existente",
    description: "Squad já cadastrada",
    portoCoordinator: "Ana",
    projectManager: "Bruno",
    projectId: "project-1",
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    members: 2,
};
const createdSquad: Squad = {
    ...existingSquad,
    id: "squad-2",
    name: "Nova squad",
    description: "Squad de pagamentos",
    projectId: "",
    members: 0,
};

function squadPage(content: Squad[]) {
    return { content, totalPages: 1, totalElements: content.length, number: 0, size: 9 };
}

function renderProject(initial: Partial<Project> = {}) {
    const onSave = vi.fn();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const result = render(
        <QueryClientProvider client={queryClient}>
            <ProjectForm
                initial={{ name: "Projeto de pagamentos", description: "Descrição do projeto", ...initial }}
                saving={false}
                onSave={onSave}
                onCancel={vi.fn()}
            />
        </QueryClientProvider>,
    );
    return { ...result, onSave, queryClient, user: userEvent.setup() };
}

async function openCreateModal(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: "Squads Participantes" }));
    const addButton = screen.getByRole("button", { name: "Adicionar Squad" });
    expect(addButton).toBeVisible();
    expect(addButton).toBeEnabled();
    expect(screen.getByRole("button", { name: "Selecionar Squads" })).toBeEnabled();
    await user.click(addButton);
    return screen.findByRole("dialog", { name: "Nova Squad" });
}

function fillSquad(dialog: HTMLElement) {
    const fields = within(dialog);
    fireEvent.change(fields.getByLabelText("Nome da Squad *"), { target: { value: createdSquad.name } });
    fireEvent.change(fields.getByLabelText("Descrição *"), { target: { value: createdSquad.description } });
    fireEvent.change(fields.getByLabelText("Coordenador Porto *"), { target: { value: createdSquad.portoCoordinator } });
    fireEvent.change(fields.getByLabelText("Gerente de Projeto *"), { target: { value: createdSquad.projectManager } });
}

describe("Inclusão de squads pelo formulário de projeto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(squadsApi.getActive).mockResolvedValue(squadPage([existingSquad]));
        vi.mocked(squadsApi.getInactive).mockResolvedValue(squadPage([]));
        vi.mocked(squadsApi.create).mockResolvedValue(createdSquad);
    });

    it.each([
        { mode: "cadastro", id: undefined, squads: [], saveLabel: "Salvar" },
        { mode: "edição", id: "project-1", squads: [existingSquad], saveLabel: "Salvar alterações" },
    ])("deve criar e incluir a squad no $mode, preservando os dados do projeto", async ({ id, squads, saveLabel }) => {
        const { user, onSave, container } = renderProject({ id, squads });
        const dialog = await openCreateModal(user);
        expect(container.querySelector("form form")).not.toBeInTheDocument();
        fillSquad(dialog);

        // Enter no formulário da squad não pode submeter o formulário do projeto.
        await user.click(within(dialog).getByLabelText("Nome da Squad *"));
        await user.keyboard("{Enter}");

        expect(await screen.findByText(createdSquad.name)).toBeVisible();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(squadsApi.create).toHaveBeenCalledOnce();
        expect(squadsApi.create).toHaveBeenCalledWith({
            name: createdSquad.name,
            description: createdSquad.description,
            portoCoordinator: createdSquad.portoCoordinator,
            projectManager: createdSquad.projectManager,
        });
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent(`Total de squads: ${squads.length + 1}`);
        expect(onSave).not.toHaveBeenCalled();

        await user.click(screen.getByRole("button", { name: "Dados Gerais" }));
        expect(screen.getByLabelText("NOME DO PROJETO *")).toHaveValue("Projeto de pagamentos");
        expect(screen.getByLabelText("DESCRIÇÃO *")).toHaveValue("Descrição do projeto");
        await user.click(screen.getByRole("button", { name: "Squads Participantes" }));
        expect(screen.getByText(createdSquad.name)).toBeVisible();
        await user.click(screen.getByRole("button", { name: saveLabel }));
        expect(onSave).toHaveBeenCalledOnce();
        expect(onSave).toHaveBeenCalledWith({
            name: "Projeto de pagamentos",
            description: "Descrição do projeto",
            squadIds: [...squads.map((squad) => squad.id), createdSquad.id],
            ...(id ? { id, active: true, initialActive: true } : {}),
        });
    });

    it("deve permitir abrir e cancelar a inclusão antes de preencher os dados do projeto", async () => {
        const { user, onSave } = renderProject({ name: "", description: "", squads: [existingSquad] });
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(screen.getByText(existingSquad.name)).toBeVisible();
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent("Total de squads: 1");
        expect(squadsApi.create).not.toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
        await user.click(screen.getByRole("button", { name: "Adicionar Squad" }));
        expect(within(screen.getByRole("dialog")).getByLabelText("Nome da Squad *")).toHaveValue("");
    });

    it("deve validar os campos obrigatórios antes de criar a squad", async () => {
        const { user, onSave } = renderProject();
        const dialog = await openCreateModal(user);
        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));

        expect(await within(dialog).findByText("O nome da squad é obrigatório")).toBeVisible();
        expect(within(dialog).getByText("Coordenador Porto é obrigatório")).toBeVisible();
        expect(within(dialog).getByText("Gerente de Projeto é obrigatório")).toBeVisible();
        expect(squadsApi.create).not.toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it("deve impedir o cadastro de uma squad com nome já existente", async () => {
        const { user } = renderProject();
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        fireEvent.change(within(dialog).getByLabelText("Nome da Squad *"), {
            target: { value: ` ${existingSquad.name.toUpperCase()} ` },
        });
        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));

        expect(await within(dialog).findByText("Já existe uma squad cadastrada com este nome.")).toBeVisible();
        expect(squadsApi.create).not.toHaveBeenCalled();
    });

    it("deve preservar o formulário e as squads selecionadas quando a API falhar e permitir tentar novamente", async () => {
        vi.mocked(squadsApi.create).mockRejectedValueOnce(new Error("Não foi possível criar a squad."));
        const { user, onSave } = renderProject({ squads: [existingSquad] });
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Não foi possível criar a squad."));
        expect(dialog).toBeVisible();
        expect(within(dialog).getByLabelText("Nome da Squad *")).toHaveValue(createdSquad.name);
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent("Total de squads: 1");
        expect(onSave).not.toHaveBeenCalled();

        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));
        expect(await screen.findByText(createdSquad.name)).toBeVisible();
        expect(screen.getByText(existingSquad.name)).toBeVisible();
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent("Total de squads: 2");
    });

    it("deve bloquear novos envios e fechamento durante a criação", async () => {
        let finishCreate!: (squad: Squad) => void;
        vi.mocked(squadsApi.create).mockImplementationOnce(() => new Promise((resolve) => { finishCreate = resolve; }));
        const { user } = renderProject();
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        const createButton = within(dialog).getByRole("button", { name: "Criar squad" });
        await user.click(createButton);

        await waitFor(() => expect(createButton).toBeDisabled());
        expect(within(dialog).getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(within(dialog).getByRole("button", { name: "Fechar cadastro de squad" })).toBeDisabled();
        await user.click(createButton);
        await user.keyboard("{Escape}");
        expect(dialog).toBeInTheDocument();
        expect(squadsApi.create).toHaveBeenCalledOnce();

        await act(async () => finishCreate(createdSquad));
        expect(await screen.findByText(createdSquad.name)).toBeVisible();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("deve manter a seleção de squads existentes e evitar duplicar a squad criada", async () => {
        const { user, onSave } = renderProject({ squads: [existingSquad] });
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));
        await screen.findByText(createdSquad.name);
        vi.mocked(squadsApi.getActive).mockResolvedValue(squadPage([existingSquad, createdSquad]));

        await user.click(screen.getByRole("button", { name: "Selecionar Squads" }));
        expect(await screen.findByRole("checkbox", { name: `Selecionar linha ${createdSquad.id}` })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: `Selecionar linha ${existingSquad.id}` })).toBeChecked();
        await user.click(screen.getByRole("button", { name: "Adicionar 2 squads" }));
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent("Total de squads: 2");
        await user.click(screen.getByRole("button", { name: "Salvar" }));
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ squadIds: [existingSquad.id, createdSquad.id] }));
    });

    it("deve exibir a squad criada mesmo quando a página atual da tabela estiver completa", async () => {
        const squads = Array.from({ length: 9 }, (_, index) => ({ ...existingSquad, id: `existing-${index}` }));
        const { user, onSave } = renderProject({ squads });
        const dialog = await openCreateModal(user);
        fillSquad(dialog);
        await user.click(within(dialog).getByRole("button", { name: "Criar squad" }));

        expect(await screen.findByText(createdSquad.name)).toBeVisible();
        expect(screen.getByText(/Total de squads:/)).toHaveTextContent("Total de squads: 10");
        await user.click(screen.getByRole("button", { name: "Salvar" }));
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
            squadIds: [...squads.map((squad) => squad.id), createdSquad.id],
        }));
    });
});
