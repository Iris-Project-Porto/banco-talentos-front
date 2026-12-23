import { useFormContext, Controller } from "react-hook-form";
import { Input, Select } from "@/components/ui";
import { type VagaFormData, VAGA_FIELD_LIMITS } from "../../validations/validations";
import { useVagaDependencies } from "../VagaWizard/hooks/useVagaDependencies/useVagaDependencies";

const EXPERIENCE_LEVEL_OPTIONS = [
    { value: "JUNIOR", label: "Júnior" },
    { value: "PLENO", label: "Pleno" },
    { value: "SENIOR", label: "Sênior" },
    { value: "ESPECIALISTA", label: "Especialista" },
];

const MODALITY_OPTIONS = [
    { value: "", label: "Selecione..." },
    { value: "REMOTO", label: "Remoto" },
    { value: "HIBRIDO", label: "Híbrido" },
    { value: "PRESENCIAL", label: "Presencial" },
];

interface Props {
    canEdit: boolean;
    dependencies: ReturnType<typeof useVagaDependencies>;
}

export function GeneralFields({ canEdit, dependencies }: Props) {
    const { register, control, formState: { errors } } = useFormContext<VagaFormData>();
    const { filteredProjects, filteredSquads, loadingProjects, loadingSquads } = dependencies;

    return (
        <div className="flex flex-col gap-5">
            <fieldset disabled={!canEdit} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4">
                <Input
                    label="Título da Vaga *"
                    placeholder="Ex: Desenvolvedor React Sênior"
                    error={errors.title?.message}
                    maxLength={VAGA_FIELD_LIMITS.title}
                    showCounter={false}
                    {...register("title")}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Controller
                    name="projectId"
                    control={control}
                    render={({ field }) => (
                        <Select
                            label="Projeto *"
                            options={[
                                { value: "", label: loadingProjects ? "Carregando..." : "Selecione um projeto" },
                                ...filteredProjects.map((p: { id: string; name: string }) => ({ value: p.id, label: p.name })),
                            ]}
                            error={errors.projectId?.message}
                            disabled={loadingProjects || !canEdit}
                            {...field}
                        />
                    )}
                />

                <Controller
                    name="squadId"
                    control={control}
                    render={({ field }) => (
                        <Select
                            label="Squad Responsável *"
                            options={[
                                {
                                    value: "",
                                    label: loadingSquads
                                        ? "Carregando..."
                                        : filteredSquads.length === 0
                                            ? "Nenhuma squad neste projeto"
                                            : "Selecione uma squad",
                                },
                                ...filteredSquads.map((s: { id: string; name: string }) => ({ value: s.id, label: s.name })),
                            ]}
                            error={errors.squadId?.message}
                            disabled={(!loadingProjects && filteredSquads.length === 0) || loadingSquads || !canEdit}
                            {...field}
                        />
                    )}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                    label="Nível de Experiência (Senioridade) *"
                    options={EXPERIENCE_LEVEL_OPTIONS}
                    error={errors.experienceLevel?.message}
                    {...register("experienceLevel")}
                />
                <Select
                    label="Modalidade *"
                    options={MODALITY_OPTIONS}
                    error={errors.modality?.message}
                    {...register("modality")}
                />
            </div>

            </fieldset>

            <fieldset disabled={!canEdit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                    label="Data de Abertura *"
                    type="date"
                    error={errors.openingDate?.message}
                    {...register("openingDate")}
                />
                <Input
                    label="Data de Encerramento (Opcional)"
                    type="date"
                    {...register("closingDate")}
                />
            </fieldset>

            <fieldset disabled={!canEdit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                    label="Recrutador *"
                    placeholder="Nome do recrutador"
                    error={errors.recruiter?.message}
                    maxLength={VAGA_FIELD_LIMITS.recruiter}
                    showCounter={false}
                    {...register("recruiter")}
                />
                <Input
                    label="Semanas de Alocação Estimadas (Opcional)"
                    type="number"
                    min={VAGA_FIELD_LIMITS.estimatedAllocationWeeks.min}
                    max={VAGA_FIELD_LIMITS.estimatedAllocationWeeks.max}
                    error={errors.estimatedAllocationWeeks?.message}
                    {...register("estimatedAllocationWeeks")}
                />
                <div className="flex items-center mt-6">
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                        <input type="checkbox" className="w-4 h-4 text-pink rounded focus:ring-pink" {...register("isUrgent")} />
                        Vaga Urgente
                    </label>
                </div>
            </fieldset>
        </div>
    );
}
