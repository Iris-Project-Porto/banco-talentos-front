import { useFormContext } from "react-hook-form";
import { Input, Select, Textarea } from "@/components/ui";
import type { ProjectEditFormInput } from "../../../../validations/validations";

const textareaCls =
    "w-full font-sans text-base rounded-lg px-3.5 py-2.5 outline-none transition-all bg-white border border-slate-300 focus:border-pink focus:shadow-focus-pink text-slate-900 placeholder:text-slate-400 resize-none";

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Ativo" },
    { value: "INACTIVE", label: "Inativo" },
];

interface Props {
    isEdit: boolean;
    isInactive: boolean;
}

export function GeneralDataTab({ isEdit, isInactive }: Props) {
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
                maxLength={255}
                required
                {...register("name")}
                disabled={isInactive}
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
                label="DESCRIÇÃO *"
                placeholder="Descreva brevemente o objetivo do projeto"
                className={textareaCls}
                rows={4}
                error={errors.description?.message}
                maxLength={500}
                required
                {...register("description")}
                disabled={isInactive}
            />
        </div>
    );
}
