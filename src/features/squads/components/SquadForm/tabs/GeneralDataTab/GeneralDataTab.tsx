import { useFormContext } from "react-hook-form";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { SQUAD_FIELD_LIMITS, type SquadFormData } from "../../../../validations/validations";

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
                    {...register("name")}
                    error={errors.name?.message}
                    maxLength={SQUAD_FIELD_LIMITS.name}
                    showCounter={false}
                />

                {isEdit && (
                    <Select
                        label="Status"
                        options={STATUS_OPTIONS}
                        {...register("status")}
                    />
                )}
                <Textarea
                    label="Descrição *"
                    placeholder="Descreva o propósito e os objetivos da squad"
                    rows={4}
                    className="text-sm border-slate-200 transition-colors hover:border-slate-300 focus:ring-4 focus:ring-pink/10 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed resize-y min-h-[100px]"
                    maxLength={500}
                    error={errors.description?.message}
                    required
                    {...register("description")}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Input
                        label="Coordenador Porto *"
                        placeholder="Nome do coordenador"
                        {...register("portoCoordinator")}
                        error={errors.portoCoordinator?.message}
                        maxLength={SQUAD_FIELD_LIMITS.coordinator}
                        showCounter={false}
                    />

                    <Input
                        label="Gerente de Projeto *"
                        placeholder="Nome do gerente"
                        {...register("projectManager")}
                        error={errors.projectManager?.message}
                        maxLength={SQUAD_FIELD_LIMITS.projectManager}
                        showCounter={false}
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
