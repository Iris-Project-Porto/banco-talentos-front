import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SquadForm } from "./SquadForm";
import type { Squad } from "../../types/types";
import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";

vi.mock("react-hot-toast", () => ({ default: vi.fn() }));

describe("SquadForm Component", () => {
    it("deve voltar aos dados gerais e mostrar todos os obrigatórios vazios ao salvar", async () => {
        const onSave = vi.fn();
        const user = userEvent.setup();
        render(<SquadForm initial={{}} saving={false} onSave={onSave} onCancel={vi.fn()} />);
        const save = screen.getByRole("button", { name: "Salvar" });
        expect(save).toBeEnabled();
        await user.click(screen.getByRole("button", { name: "Próximo: Recursos da Squad" }));
        await user.click(save);
        for (const message of ["O nome da squad é obrigatório", "A descrição é obrigatória", "Coordenador Porto é obrigatório", "Gerente de Projeto é obrigatório"]) {
            expect(await screen.findByText(message)).toBeVisible();
        }
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onSave).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.getByLabelText("Nome da Squad *")).toHaveFocus());
    });

    it("deve truncar a descrição no limite e atualizar o contador", () => {
        render(<SquadForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);
        const description = screen.getByLabelText("Descrição *");

        fireEvent.change(description, { target: { value: "d".repeat(550) } });

        expect(description).toHaveAttribute("maxLength", "500");
        expect(description).toHaveValue("d".repeat(500));
        expect(screen.getByText("500/500")).toBeInTheDocument();
    });

    it("deve limitar os campos gerais da squad sem exibir contadores", () => {
        render(<SquadForm initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        const name = screen.getByLabelText("Nome da Squad *");
        const coordinator = screen.getByLabelText("Coordenador Porto *");
        const projectManager = screen.getByLabelText("Gerente de Projeto *");

        expect(name).toHaveAttribute("maxLength", "80");
        expect(coordinator).toHaveAttribute("maxLength", "120");
        expect(projectManager).toHaveAttribute("maxLength", "120");
        expect(screen.queryByText("0/80")).not.toBeInTheDocument();
        expect(screen.queryByText("0/120")).not.toBeInTheDocument();

        fireEvent.change(name, { target: { value: "S".repeat(90) } });
        fireEvent.change(coordinator, { target: { value: "C".repeat(130) } });
        fireEvent.change(projectManager, { target: { value: "G".repeat(130) } });

        expect(name).toHaveValue("S".repeat(80));
        expect(coordinator).toHaveValue("C".repeat(120));
        expect(projectManager).toHaveValue("G".repeat(120));
    });

    const mockInitialSquad: Partial<Squad> = {
        id: "sq-1",
        name: "Squad Pagamentos",
        description: "Squad responsável pela área de pagamentos",
        portoCoordinator: "Carlos Silva",
        projectManager: "Mariana Souza",
        active: true,
        recursos: [
            {
                id: "rec-1",
                name: "Lucas Dev",
                email: "lucas@example.com",
                jobTitle: "Tech Lead",
                status: "ACTIVE",
                statusRecurso: "AVAILABLE",
                statusMatricula: "NOT_REQUIRED",
                possuiMaquinaCliente: false,
                maquinas: [],
            },
        ],
    };

    it("deve preencher os campos com os valores iniciais e enviar recursos com jobTitle no payload ao salvar", async () => {
        const handleSave = vi.fn();
        const user = userEvent.setup();

        render(
            <SquadForm
                initial={mockInitialSquad}
                existingSquads={[]}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        expect(screen.getByDisplayValue("Squad Pagamentos")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Carlos Silva")).toBeInTheDocument();

        const saveBtn = screen.getByRole("button", { name: /Salvar alterações/i });
        await user.click(saveBtn);

        await waitFor(() => {
            expect(handleSave).toHaveBeenCalledTimes(1);
        });

        const sentPayload = handleSave.mock.calls[0][0];
        expect(sentPayload).toMatchObject({
            id: "sq-1",
            name: "Squad Pagamentos",
            description: "Squad responsável pela área de pagamentos",
            portoCoordinator: "Carlos Silva",
            projectManager: "Mariana Souza",
            recursoIds: ["rec-1"],
            recursos: [
                {
                    id: "rec-1",
                    jobTitle: "Tech Lead",
                },
            ],
        });
    });

    it("deve disparar onCancel ao clicar em Cancelar ou no botão de voltar", async () => {
        const handleCancel = vi.fn();
        const user = userEvent.setup();

        render(
            <SquadForm
                initial={{}}
                existingSquads={[]}
                saving={false}
                onSave={vi.fn()}
                onCancel={handleCancel}
            />
        );

        const cancelBtn = screen.getByRole("button", { name: "Cancelar" });
        await user.click(cancelBtn);

        expect(handleCancel).toHaveBeenCalledTimes(1);
    });
});

