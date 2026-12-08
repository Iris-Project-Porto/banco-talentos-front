import { useFormContext } from "react-hook-form";
import { Button, Input, Select, Textarea } from "@/components/ui";
import {
    SQUAD_LIMITS,
    type SquadFormData,
} from "../../../../validations/validations";

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Ativo" },
    { value: "INACTIVE", label: "Inativo" },
];

interface Props {
    isEdit: boolean;
    onNext?: () => void;
}

export function GeneralDataTab({ isEdit, onNext }: Props) {
    const {
        register,
        formState: { errors },
    } = useFormContext<SquadFormData>();

    return (
        <div className="p-6">
            <div className="flex flex-col gap-6 w-full">
                <Input
                    label="Nome da Squad *"
                    placeholder="Digite o nome da squad"
                    maxLength={SQUAD_LIMITS.NAME}
                    showCounter
                    {...register("name")}
                    error={errors.name?.message}
                />

                {isEdit && (
                    <Select
                        label="Status"
                        options={STATUS_OPTIONS}
                        {...register("status")}
                    />
                )}
                <Textarea
                    aria-required="true"
                    aria-invalid={Boolean(errors.description)}
                    label="Descrição *"
                    placeholder="Descreva o propósito e os objetivos da squad"
                    rows={4}
                    className="resize-y min-h-[100px]"
                    maxLength={SQUAD_LIMITS.DESCRIPTION}
                    error={errors.description?.message}
                    {...register("description")}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Input
                        label="Coordenador Porto *"
                        placeholder="Nome do coordenador"
                        maxLength={SQUAD_LIMITS.PORTO_COORDINATOR}
                        showCounter
                        {...register("portoCoordinator")}
                        error={errors.portoCoordinator?.message}
                    />

                    <Input
                        label="Gerente de Projeto *"
                        placeholder="Nome do gerente"
                        maxLength={SQUAD_LIMITS.PROJECT_MANAGER}
                        showCounter
                        {...register("projectManager")}
                        error={errors.projectManager?.message}
                    />
                </div>

                {onNext && (
                    <div className="flex justify-end pt-4 border-t border-slate-100">
                        <Button type="button" variant="primary" onClick={onNext}>
                            Próximo: Recursos da Squad
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
