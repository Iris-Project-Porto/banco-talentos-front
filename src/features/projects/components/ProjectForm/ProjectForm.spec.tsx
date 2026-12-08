import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import userEvent from "@testing-library/user-event";
import { ProjectForm } from "./ProjectForm";

vi.mock("react-hot-toast", () => ({ default: vi.fn() }));

describe("Componente ProjectForm", () => {
    it("deve renderizar a página de cadastro quando não houver ID inicial", () => {
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        expect(screen.getByText("Cadastrar Projeto")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    });

    it("deve renderizar os campos do formulário", () => {
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        expect(screen.getByText("NOME DO PROJETO *")).toBeInTheDocument();
        expect(screen.getByText("DESCRIÇÃO *")).toBeInTheDocument();
    });

    it("deve renderizar a página de edição e o campo de status", () => {
        render(
            <ProjectForm
                initial={{
                    id: "project-1",
                    name: "Migração de Cloud",
                    description: "Desc",
                    active: false,
                }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />,
        );

        expect(screen.getByText("Editar Projeto")).toBeInTheDocument();
        expect(screen.getByText("STATUS *")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeInTheDocument();
    });

    it("deve invocar onCancel ao clicar em voltar", async () => {
        const handleCancel = vi.fn();
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={handleCancel} />);

        await userEvent.click(screen.getByRole("button", { name: "Voltar para projetos" }));

        expect(handleCancel).toHaveBeenCalledOnce();
    });

    it("deve permitir salvar vazio, abrir a aba com erros e impedir o cadastro até corrigir", async () => {
        const onSave = vi.fn();
        const user = userEvent.setup();
        render(<ProjectForm initial={{}} saving={false} onSave={onSave} onCancel={vi.fn()} />);

        expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
        await user.click(screen.getByRole("button", { name: "Squads Participantes" }));
        await user.click(screen.getByRole("button", { name: "Salvar" }));
        expect(await screen.findByText("Nome do projeto é obrigatório")).toBeVisible();
        expect(screen.getByText("Descrição é obrigatória")).toBeVisible();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onSave).not.toHaveBeenCalled();
        const name = screen.getByLabelText("NOME DO PROJETO *");
        await waitFor(() => expect(name).toHaveFocus());
        await user.type(name, "Novo projeto");
        expect(screen.queryByText("Nome do projeto é obrigatório")).not.toBeInTheDocument();
        expect(screen.getByText("Descrição é obrigatória")).toBeVisible();
        await user.type(screen.getByLabelText("DESCRIÇÃO *"), "Descrição do projeto");
        await user.click(screen.getByRole("button", { name: "Salvar" }));
        expect(onSave).toHaveBeenCalledOnce();
    });

    it("deve executar a mesma validação ao submeter pelo formulário", async () => {
        const onSave = vi.fn();
        const { container } = render(<ProjectForm initial={{}} saving={false} onSave={onSave} onCancel={vi.fn()} />);
        expect(container.querySelector("form")).toHaveAttribute("novalidate");
        fireEvent.submit(container.querySelector("form")!);
        expect(await screen.findByText("Nome do projeto é obrigatório")).toBeVisible();
        expect(screen.getByText("Descrição é obrigatória")).toBeVisible();
        expect(onSave).not.toHaveBeenCalled();
    });

    it("deve habilitar o botão de salvar quando os campos obrigatórios estiverem preenchidos", async () => {
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        await userEvent.type(
            screen.getByPlaceholderText("Ex: Migração de Cloud, Portal do Cliente..."),
            "Portal do Cliente",
        );
        await userEvent.type(
            screen.getByPlaceholderText("Descreva brevemente o objetivo do projeto"),
            "Portal web para clientes",
        );

        expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    });

    it("deve exibir erro ao cadastrar um projeto com nome duplicado", async () => {
        render(
            <ProjectForm
                initial={{}}
                existingProjects={[{ id: "1", name: "Migração de Cloud" }]}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />,
        );

        await userEvent.type(
            screen.getByPlaceholderText("Ex: Migração de Cloud, Portal do Cliente..."),
            "Migração de Cloud",
        );
        await userEvent.type(
            screen.getByPlaceholderText("Descreva brevemente o objetivo do projeto"),
            "Descrição do projeto",
        );
        await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

        expect(screen.getByText("Já existe um projeto cadastrado com este nome.")).toBeInTheDocument();
    });

    it("deve chamar onSave com os dados corretos ao criar", async () => {
        const handleSave = vi.fn();
        render(<ProjectForm initial={{}} saving={false} onSave={handleSave} onCancel={vi.fn()} />);

        await userEvent.type(
            screen.getByPlaceholderText("Ex: Migração de Cloud, Portal do Cliente..."),
            "Portal do Cliente",
        );
        await userEvent.type(
            screen.getByPlaceholderText("Descreva brevemente o objetivo do projeto"),
            "Portal web para clientes",
        );
        await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

        expect(handleSave).toHaveBeenCalledWith({
            name: "Portal do Cliente",
            description: "Portal web para clientes",
            squadIds: [],
        });
    });

    it("deve chamar onSave com status ao editar", async () => {
        const handleSave = vi.fn();
        render(
            <ProjectForm
                initial={{
                    id: "project-1",
                    name: "Legado",
                    description: "Sistema legado",
                    active: false,
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />,
        );

        await userEvent.selectOptions(screen.getByRole("combobox"), "ACTIVE");
        await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(handleSave).toHaveBeenCalledWith({
            name: "Legado",
            description: "Sistema legado",
            id: "project-1",
            active: true,
            initialActive: false,
            squadIds: [],
        });
    });

    it("deve invocar onCancel ao clicar em Cancelar", async () => {
        const handleCancel = vi.fn();
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={handleCancel} />);

        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(handleCancel).toHaveBeenCalledOnce();
    });

    it("deve desabilitar o botão de salvar durante o envio", () => {
        render(<ProjectForm initial={{}} saving onSave={vi.fn()} onCancel={vi.fn()} />);

        expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    });

    it("deve exibir contadores dinâmicos e truncar texto acima do limite", () => {
        render(<ProjectForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        expect(screen.getByText("0/255")).toBeInTheDocument();
        expect(screen.getByText("0/500")).toBeInTheDocument();

        const nameInput = screen.getByPlaceholderText("Ex: Migração de Cloud, Portal do Cliente...") as HTMLInputElement;
        const descriptionInput = screen.getByPlaceholderText("Descreva brevemente o objetivo do projeto") as HTMLTextAreaElement;

        fireEvent.change(nameInput, { target: { value: "a".repeat(300) } });
        fireEvent.change(descriptionInput, { target: { value: "b".repeat(550) } });

        expect(nameInput.value).toHaveLength(255);
        expect(descriptionInput.value).toHaveLength(500);
        expect(screen.getByText("255/255")).toBeInTheDocument();
        expect(screen.getByText("500/500")).toBeInTheDocument();
    });
});
