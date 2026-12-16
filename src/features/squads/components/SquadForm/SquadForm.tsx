import { useEffect, useMemo, useRef, useState } from "react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { Button, FloatingActionButton } from "@/components/ui";
import type { Squad, SquadPayload } from "../../types/types";
import {
    createSquadSchema,
    type SquadFormData,
    type SquadFormInput,
} from "../../validations/validations";
import { GeneralDataTab } from "./tabs/GeneralDataTab/GeneralDataTab";
import { SquadFormTabs, type SquadFormTab } from "./SquadFormTabs";
import { SquadResourcesTab } from "./tabs/SquadResourcesTab/SquadResourcesTab";

interface Props {
    initial: Partial<Squad> & { id?: string };
    existingSquads?: Pick<Squad, "id" | "name">[];
    saving: boolean;
    onSave: (data: SquadPayload & { id?: string; active?: boolean; initialActive?: boolean }) => void;
    onCancel: () => void;
}

export function SquadForm({ initial, existingSquads = [], saving, onSave, onCancel }: Props) {
    const isEdit = Boolean(initial.id);
    const [activeTab, setActiveTab] = useState<SquadFormTab>("general");
    const formRef = useRef<HTMLDivElement>(null);

    const schema = useMemo(
        () => createSquadSchema(existingSquads, initial.id),
        [existingSquads, initial.id],
    );

    const methods = useForm<SquadFormInput>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: initial.name || "",
            description: initial.description || "",
            portoCoordinator: initial.portoCoordinator || "",
            projectManager: initial.projectManager || "",
            status: initial.active === false ? "INACTIVE" : "ACTIVE",
            recursos: initial.recursos || [],
        },
    });

    useEffect(() => {
        if (initial && initial.id) {
            methods.reset({
                name: initial.name || "",
                description: initial.description || "",
                portoCoordinator: initial.portoCoordinator || "",
                projectManager: initial.projectManager || "",
                status: initial.active === false ? "INACTIVE" : "ACTIVE",
                recursos: initial.recursos || [],
            });
        }
    }, [initial.id]);

    const { handleSubmit } = methods;

    function onInvalid() {
        setActiveTab("general");
        showFormValidationErrors(formRef.current);
    }

    function onSubmit(data: SquadFormData) {
        const payload: SquadPayload & { id?: string; active?: boolean; initialActive?: boolean } = {
            name: data.name.trim(),
            description: data.description.trim(),
            portoCoordinator: data.portoCoordinator.trim(),
            projectManager: data.projectManager.trim(),
            recursoIds: (data.recursos || []).map((r) => r.id),
            recursos: (data.recursos || []).map((r) => ({
                id: r.id,
                jobTitle: r.jobTitle || "",
            })),
        };

        if (isEdit) {
            payload.id = initial.id;
            payload.active = data.status === "ACTIVE";
            payload.initialActive = initial.active ?? true;
        }

        onSave(payload);
    }

    return (
        <div ref={formRef} className="flex flex-col gap-6 pb-24">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        aria-label="Voltar para squads"
                        className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            {isEdit ? "Editar Squad" : "Cadastrar Squad"}
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-400">
                            Preencha as informações da squad
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                    <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
                        Cancelar
                    </Button>
                </div>
            </header>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card flex flex-col">
                <FormProvider {...methods}>
                    <form
                        noValidate
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSubmit(onSubmit, onInvalid)(e);
                        }}
                        className="flex-1 flex flex-col"
                    >
                        <div>
                            <GeneralDataTab isEdit={isEdit}/>
                        </div>
                    </form>
                </FormProvider>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card flex flex-col">
                <FormProvider {...methods}>
                    <form
                        noValidate
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSubmit(onSubmit, onInvalid)(e);
                        }}
                        className="flex-1 flex flex-col"
                    >
                        <div>
                            <SquadResourcesTab onBack={() => setActiveTab("general")} />
                        </div>
                    </form>
                </FormProvider>
            </div>

            <FloatingActionButton
                label={isEdit ? "Salvar alterações" : "Salvar"}
                loading={saving}
                onClick={(e) => {
                    e.preventDefault();
                    handleSubmit(onSubmit, onInvalid)(e);
                }}
            />
        </div>
    );
}
