import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import { ClientMachinesSection } from "./ClientMachinesSection";

vi.mock("react-hot-toast", () => ({ default: vi.fn() }));

describe("Validação da máquina", () => {
    it("deve aplicar limites nos campos da máquina sem exibir contadores", async () => {
        const user = userEvent.setup();
        render(<ClientMachinesSection equipments={[]} onSaveEquipment={vi.fn()} onDeleteEquipment={vi.fn()} hasClientMachine onHasClientMachineChange={vi.fn()} />);
        await user.click(screen.getByRole("button", { name: /Adicionar Máquina/i }));

        const limits = [
            ["Tag / Número de Série do Notebook", "50"],
            ["Hostname do Notebook", "63"],
            ["Número do Ativo", "30"],
            ["Marca e Sistema Operacional", "100"],
            ["Processador", "100"],
        ] as const;

        for (const [label, limit] of limits) {
            const input = screen.getByLabelText(label);
            expect(input).toHaveAttribute("maxLength", limit);
            expect(screen.queryByText(`0/${limit}`)).not.toBeInTheDocument();
        }

        const tag = screen.getByLabelText("Tag / Número de Série do Notebook");
        fireEvent.change(tag, { target: { value: "T".repeat(60) } });
        expect(tag).toHaveValue("T".repeat(50));
    });

    it("deve exigir observação apenas para máquina inativa e permitir corrigir antes de salvar", async () => {
        const onSave = vi.fn();
        const user = userEvent.setup();
        render(<ClientMachinesSection equipments={[]} onSaveEquipment={onSave} onDeleteEquipment={vi.fn()} hasClientMachine onHasClientMachineChange={vi.fn()} />);
        await user.click(screen.getByRole("button", { name: /Adicionar Máquina/i }));
        await user.selectOptions(screen.getByLabelText("Status da Máquina *"), "INACTIVE");
        const save = screen.getByRole("button", { name: "Salvar Máquina" });
        expect(save).toBeEnabled();
        await user.click(save);
        expect(screen.getByText("Informe a observação quando o status da máquina for Inativo.")).toBeVisible();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onSave).not.toHaveBeenCalled();
        await user.type(screen.getByPlaceholderText("Informe o motivo da inativação"), "Equipamento devolvido");
        expect(screen.queryByText("Informe a observação quando o status da máquina for Inativo.")).not.toBeInTheDocument();
        await user.click(save);
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ status: "INACTIVE", notes: "Equipamento devolvido" }), null);
    });
});
