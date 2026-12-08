import toast from "react-hot-toast";

export const FORM_VALIDATION_MESSAGE =
    "Preencha os campos obrigatórios e revise os dados destacados.";

export function showFormValidationErrors(container: HTMLElement | null) {
    toast(FORM_VALIDATION_MESSAGE, { id: "form-validation", icon: "ℹ️" });

    // Aguarda a renderização dos erros e a abertura da aba correspondente.
    setTimeout(() => {
        if (!container?.isConnected) return;
        const invalid = Array.from(container.querySelectorAll<HTMLElement>('[aria-invalid="true"]'));
        for (const element of invalid) {
            const field = element.matches("input, select, textarea, button")
                ? element
                : element.querySelector<HTMLElement>("input:not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)") ?? element;
            if (field.matches(":disabled") || field.closest('[hidden], .hidden')) continue;
            field.focus();
            field.scrollIntoView?.({ behavior: "smooth", block: "center" });
            break;
        }
    }, 0);
}
