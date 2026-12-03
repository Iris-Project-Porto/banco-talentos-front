import { useFormContext } from "react-hook-form";
import { Button, Input, Select } from "@/components/ui";
import type { SquadFormData } from "../../../../validations/validations";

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
                />

                {isEdit && (
                    <Select
                        label="Status"
                        options={STATUS_OPTIONS}
                        {...register("status")}
                    />
                )}
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="squad-description" className="text-sm font-medium text-slate-700">Descrição *</label>
                    <textarea
                        id="squad-description"
                        aria-required="true"
                        aria-invalid={!!errors.description}
                        aria-describedby={errors.description ? "squad-description-error" : undefined}
                        placeholder="Descreva o propósito e os objetivos da squad"
                        rows={4}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none transition-colors hover:border-slate-300 focus:border-pink focus:ring-4 focus:ring-pink/10 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed resize-y min-h-[100px]"
                        {...register("description")}
                    />
                    {errors.description?.message && (
                        <p id="squad-description-error" className="text-sm text-red-500">{errors.description.message}</p>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Input
                        label="Coordenador Porto *"
                        placeholder="Nome do coordenador"
                        {...register("portoCoordinator")}
                        error={errors.portoCoordinator?.message}
                    />

                    <Input
                        label="Gerente de Projeto *"
                        placeholder="Nome do gerente"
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
