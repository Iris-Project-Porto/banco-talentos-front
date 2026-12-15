import { useEffect, useId, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Button } from "@/components/ui";
import { getApiError } from "@/lib/axios";
import { showFormValidationErrors } from "@/utils/formValidation";
import { squadsApi } from "../../api/squads.api";
import type { Squad, SquadPayload } from "../../types/types";
import { createSquadSchema, type SquadFormData } from "../../validations/validations";
import { GeneralDataTab } from "../SquadForm/tabs/GeneralDataTab/GeneralDataTab";

interface Props {
    onCreated: (squad: Squad) => void;
    onClose: () => void;
}

export function SquadCreateModal({ onCreated, onClose }: Props) {
    const titleId = useId();
    const formRef = useRef<HTMLFormElement>(null);
    const queryClient = useQueryClient();
    const { data: existingSquads = [] } = useQuery({
        queryKey: ["squads", "catalog"],
        queryFn: async () => {
            const [active, inactive] = await Promise.all([
                squadsApi.getActive({ page: 0, size: 500 }),
                squadsApi.getInactive({ page: 0, size: 500 }),
            ]);
            return [...(active.content ?? []), ...(inactive.content ?? [])].map(({ id, name }) => ({ id, name }));
        },
    });
    const schema = useMemo(() => createSquadSchema(existingSquads), [existingSquads]);
    const methods = useForm<SquadFormData>({
        resolver: zodResolver(schema),
        defaultValues: { name: "", description: "", portoCoordinator: "", projectManager: "" },
    });
    const { handleSubmit, setFocus } = methods;

    useEffect(() => {
        setFocus("name");
    }, [setFocus]);

    const createMutation = useMutation({
        mutationFn: (payload: SquadPayload) => squadsApi.create(payload),
        onSuccess: (squad) => {
            void queryClient.invalidateQueries({ queryKey: ["squads"] });
            toast.success("Squad salva com sucesso!");
            onCreated(squad);
        },
        onError: (error) => {
            const message = getApiError(error, "Ocorreu um erro ao salvar a squad. Por favor, tente novamente.");
            toast.error(
                /duplicate|unique/i.test(message)
                    ? "Já existe uma squad cadastrada com este nome."
                    : message,
            );
        },
    });

    function closeModal() {
        if (!createMutation.isPending) onClose();
    }

    function onSubmit(data: SquadFormData) {
        if (createMutation.isPending) return;
        createMutation.mutate({
            name: data.name,
            description: data.description,
            portoCoordinator: data.portoCoordinator,
            projectManager: data.projectManager,
        });
    }

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={closeModal} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-login"
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        event.stopPropagation();
                        closeModal();
                    }
                }}
            >
                <div className="flex items-center justify-between border-b border-slate-200 px-7 py-5">
                    <h2 id={titleId} className="text-lg font-bold text-slate-900">Nova Squad</h2>
                    <button
                        type="button"
                        aria-label="Fechar cadastro de squad"
                        disabled={createMutation.isPending}
                        onClick={closeModal}
                        className="text-xl leading-none text-slate-400 hover:text-slate-600 disabled:opacity-50"
                    >
                        &times;
                    </button>
                </div>
                <FormProvider {...methods}>
                    <form
                        ref={formRef}
                        noValidate
                        className="flex min-h-0 flex-col"
                        onSubmit={(event) => {
                            // O portal evita forms aninhados; o evento também precisa ficar no cadastro da squad.
                            event.stopPropagation();
                            void handleSubmit(onSubmit, () => showFormValidationErrors(formRef.current))(event);
                        }}
                    >
                        <fieldset disabled={createMutation.isPending} className="min-h-0 overflow-y-auto">
                            <GeneralDataTab isEdit={false} />
                        </fieldset>
                        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 px-7 py-5">
                            <Button type="button" variant="secondary" onClick={closeModal} disabled={createMutation.isPending}>
                                Cancelar
                            </Button>
                            <Button type="submit" loading={createMutation.isPending}>
                                Criar squad
                            </Button>
                        </div>
                    </form>
                </FormProvider>
            </div>
        </div>,
        document.body,
    );
}
