import { useFormContext } from "react-hook-form";
import { Input, Select, Textarea } from "@/components/ui";
import {
    PROJECT_LIMITS,
    type ProjectEditFormInput,
} from "../../../../validations/validations";

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Ativo" },
    { value: "INACTIVE", label: "Inativo" },
];

interface Props {
    isEdit: boolean;
}

export function GeneralDataTab({ isEdit }: Props) {
    const {
        register,
        formState: { errors },
    } = useFormContext<ProjectEditFormInput>();

    return (
        <div className="flex flex-col gap-5 px-7 py-6">
            <Input
                label="NOME DO PROJETO *"
                placeholder="Ex: Migração de Cloud, Portal do Cliente..."
                error={errors.name?.message}
                maxLength={PROJECT_LIMITS.NAME}
                showCounter
                required
                {...register("name")}
            />

            {isEdit && (
                <Select
                    label="STATUS *"
                    error={errors.status?.message}
                    options={STATUS_OPTIONS}
                    {...register("status")}
                />
            )}

            <Textarea
                id="project-description"
                aria-invalid={!!errors.description}
                aria-describedby={errors.description ? "project-description-error" : undefined}
                label="DESCRIÇÃO *"
                rows={4}
                placeholder="Descreva brevemente o objetivo do projeto"
                error={errors.description?.message}
                maxLength={PROJECT_LIMITS.DESCRIPTION}
                required
                {...register("description")}
            />
        </div>
    );
}
