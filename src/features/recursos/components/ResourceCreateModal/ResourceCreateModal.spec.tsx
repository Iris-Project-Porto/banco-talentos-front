import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ResourceCreateModal } from "./ResourceCreateModal";
import { authApi } from "@/features/auth/api/auth.api";
import { resourceCreateSchema } from "../../validations/resourceCreate";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

vi.mock("@/features/auth/api/auth.api", () => ({
    authApi: {
        getGroups: vi.fn(),
    },
}));

function renderModal(props?: Partial<React.ComponentProps<typeof ResourceCreateModal>>) {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });

    return render(
        <QueryClientProvider client={queryClient}>
            <ResourceCreateModal
                saving={false}
                onSave={vi.fn()}
                onClose={vi.fn()}
                {...props}
            />
        </QueryClientProvider>,
    );
}

describe("Componente ResourceCreateModal", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(authApi.getGroups).mockResolvedValue({
            content: [{ id: "group-1", name: "Delivery" }],
        } as never);
    });

    it("deve renderizar o cabeçalho e os campos do formulário", async () => {
        renderModal();

        expect(screen.getByText("Cadastrar Recurso")).toBeInTheDocument();
        expect(screen.getByText("Nome completo *")).toBeInTheDocument();
        expect(screen.getByText("E-mail corporativo *")).toBeInTheDocument();
        expect(screen.getByText("Grupo *")).toBeInTheDocument();
        expect(await screen.findByRole("option", { name: "Delivery" })).toBeInTheDocument();
    });

    it("deve limitar nome e e-mail sem exibir contador", async () => {
        renderModal();
        await screen.findByRole("option", { name: "Delivery" });

        const name = screen.getByLabelText("Nome completo *");
        const email = screen.getByLabelText("E-mail corporativo *");

        expect(name).toHaveAttribute("maxLength", "120");
        expect(email).toHaveAttribute("maxLength", "254");
        expect(screen.queryByText("0/120")).not.toBeInTheDocument();
        expect(screen.queryByText("0/254")).not.toBeInTheDocument();

        fireEvent.change(name, { target: { value: "N".repeat(130) } });
        expect(name).toHaveValue("N".repeat(120));
    });

    it("deve validar os limites de nome e e-mail no schema", () => {
        const domain = [
            "a".repeat(63),
            "b".repeat(63),
            "c".repeat(57),
            "com",
        ].join(".");
        const validAtLimits = resourceCreateSchema.safeParse({
            name: "N".repeat(120),
            email: `${"u".repeat(64)}@${domain}`,
            groupId: "group-1",
        });
        const invalidName = resourceCreateSchema.safeParse({
            name: "N".repeat(121),
            email: "user@company.com",
            groupId: "group-1",
        });
        const invalidEmail = resourceCreateSchema.safeParse({
            name: "Nome",
            email: `${"u".repeat(64)}@${[
                "a".repeat(63),
                "b".repeat(63),
                "c".repeat(58),
                "com",
            ].join(".")}`,
            groupId: "group-1",
        });

        expect(validAtLimits.success).toBe(true);
        expect(invalidName.success).toBe(false);
        expect(invalidEmail.success).toBe(false);
    });

    it("deve invocar onClose ao clicar no botão de fechar", async () => {
        const onClose = vi.fn();
        renderModal({ onClose });

        await userEvent.click(screen.getByRole("button", { name: "×" }));
        expect(onClose).toHaveBeenCalled();
    });

    it("deve invocar onClose ao clicar em Cancelar", async () => {
        const onClose = vi.fn();
        renderModal({ onClose });

        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onClose).toHaveBeenCalled();
    });

    it("deve exibir erros de validação ao submeter formulário vazio", async () => {
        const onSave = vi.fn();
        renderModal({ onSave });
        expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();

        await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

        expect(await screen.findByText("Nome é obrigatório")).toBeInTheDocument();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onSave).not.toHaveBeenCalled();
        expect(screen.getByText("E-mail é obrigatório")).toBeInTheDocument();
        expect(screen.getAllByText("Selecione o grupo").length).toBeGreaterThanOrEqual(1);
    });

    it("deve chamar onSave com os dados corretos quando o formulário for válido", async () => {
        const onSave = vi.fn();
        renderModal({ onSave });

        await screen.findByRole("option", { name: "Delivery" });

        await userEvent.type(screen.getByPlaceholderText("Digite o nome completo"), "João Silva");
        await userEvent.type(screen.getByPlaceholderText("usuario@empresa.com"), "joao@vilt-group.com");
        await userEvent.selectOptions(screen.getByRole("combobox"), "group-1");
        await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

        expect(onSave).toHaveBeenCalled();
        expect(onSave.mock.calls[0][0]).toEqual({
            name: "João Silva",
            email: "joao@vilt-group.com",
            groupId: "group-1",
        });
    });

    it("deve desabilitar o botão de salvar durante o envio", () => {
        renderModal({ saving: true });

        expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    });
});
