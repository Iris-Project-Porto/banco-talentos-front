import { useMemo, useState } from "react";
import { useFormContext, useFieldArray, useWatch, Controller } from "react-hook-form";
import { Trash2, FileText, HelpCircle } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import { SkillFormModal, type SkillPayload } from "@/features/skills";
import { type VagaFormData } from "@/features/vagas/validations/validations";
import { ErrorMsg } from "../FormHelpers/FormHelpers";
import { useSkillsCatalog } from "./hooks/useSkillsCatalog/useSkillsCatalog";
import { VAGA_FIELD_LIMITS } from "../../validations/validations";

const SKILL_TYPE_OPTIONS = [
    { value: "MANDATORY", label: "Obrigatória" },
    { value: "DESIRABLE", label: "Desejável" },
];

const MIN_LEVEL_OPTIONS = [
    { value: "BASIC", label: "Básico" },
    { value: "INTERMEDIATE", label: "Intermediário" },
    { value: "ADVANCED", label: "Avançado" },
    { value: "SPECIALIST", label: "Especialista" },
];

export function SkillsSection({ canEdit }: { canEdit: boolean }) {
    const { register, control, formState: { errors } } = useFormContext<VagaFormData>();
    const { fields, append, remove } = useFieldArray({ control, name: "skills" });

    const { skills: skillCatalog, createMutation, isLoading } = useSkillsCatalog();
    const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
    const [activeDescriptionId, setActiveDescriptionId] = useState<string | null>(null);

    const watchedSkills = useWatch({ control, name: "skills" }) || [];
    const activeDescriptionIndex = fields.findIndex((field) => field.id === activeDescriptionId);
    const descriptionIndex = activeDescriptionIndex >= 0 ? activeDescriptionIndex : 0;
    const descriptionLength = watchedSkills[descriptionIndex]?.description?.length ?? 0;
    const totalWeight = watchedSkills.reduce((total, skill) =>
        total + (Number.isFinite(skill.importanceWeight) ? skill.importanceWeight : 0), 0);

    const skillsErrorMsg = errors.skills?.root?.message || errors.skills?.message;

    const skillOptions = useMemo(() => [
        {value: "", label: isLoading ? "Carregando..." : "Selecione uma skill"},
        ...skillCatalog.map((skill) => ({ value: skill.name, label: skill.name })),
    ],  [skillCatalog, isLoading]);

    function onSkillSave({ name, type, description, category }: SkillPayload) {
        const payload: SkillPayload = { name, type, description, category };
        
        createMutation.mutate(payload, {
            onSuccess: (createdSkill) => {
                append({ name: createdSkill.name, type: "MANDATORY", minLevel: "BASIC", importanceWeight: 1, description: createdSkill.description ?? "" });
                setIsSkillModalOpen(false);
            },
        });
    }

    return (
        <>
        <fieldset disabled={!canEdit} className={`border border-slate-200 rounded-xl px-7 py-6 bg-white flex flex-col gap-5 shadow-card ${!canEdit ? "opacity-60" : ""}`}>
            <div className="flex items-center gap-3 mb-1">
                <FileText className="w-5 h-5 text-blue-500" />
                <div className="flex items-center gap-2">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">Requisitos da Vaga</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Adicione as skills necessárias para a posição e defina o peso de cada uma.</p>
                    </div>

                    <div className="relative group ml-1 flex items-center justify-center">
                        <HelpCircle className="w-4 h-4 text-slate-400 hover:text-blue-500 cursor-help transition-colors" />
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-60 bg-slate-800 text-white text-xs rounded-xl p-4 shadow-xl z-50">
                            <p className="font-bold mb-2 text-sm text-white">Sobre os requisitos:</p>
                            <ul className="space-y-1.5 list-disc list-inside marker:text-blue-400 text-slate-300">
                                <li>Skills <span className="font-bold text-white">obrigatórias</span> são essenciais.</li>
                                <li>Skills <span className="font-bold text-white">desejáveis</span> aumentam o match.</li>
                                <li>Defina o nível mínimo esperado.</li>
                            </ul>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-x-3 px-1 pb-3 border-b border-slate-100 text-xs font-bold text-slate-700">
                <div className="col-span-3">Skill *</div>
                <div className="col-span-1">Tipo *</div>
                <div className="col-span-1">Peso (%) *</div>
                <div className="col-span-2">Nível Mínimo *</div>
                <div className="col-span-4 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span>Descrição (Opcional)</span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-normal text-slate-500" aria-live="polite">
                        {descriptionLength}/255
                    </span>
                </div>
                <div className="col-span-1 text-center">Ações</div>
            </div>

            {fields.length === 0 && (
                <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                    <p className="text-sm text-slate-500">Nenhuma skill adicionada para esta vaga.</p>
                </div>
            )}

            <div className="flex flex-col gap-4">
                {fields.map((field, index) => {
                    const skillType = watchedSkills[index]?.type || field.type;
                    const skillErr = errors.skills?.[index];
                    const currentSkillName = watchedSkills[index]?.name || field.name;
                    const rowSkillOptions = skillOptions.map((option) => ({
                        ...option,
                        disabled: option.value !== ""
                            && option.value !== currentSkillName
                            && watchedSkills.some((skill, skillIndex) =>
                                skillIndex !== index && skill.name === option.value
                            ),
                    }));

                    return (
                        <div key={field.id} className="grid grid-cols-12 gap-x-3 px-1 items-start pb-4 border-b border-slate-100 last:border-0 last:pb-0">

                            <div className="col-span-3">
                               <Controller
                                name={`skills.${index}.name`}
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        options={rowSkillOptions}
                                        aria-label={`Skill ${index + 1}`}
                                        aria-required="true"
                                        error={skillErr?.name?.message}
                                        disabled={!canEdit || isLoading}
                                        {...field}
                                    />
                                )}
                               />
                            </div>

                            <div className="col-span-1">
                                <Select
                                    options={SKILL_TYPE_OPTIONS}
                                    aria-label={`Tipo da skill ${index + 1}`}
                                    aria-required="true"
                                    error={skillErr?.type?.message}
                                    className={`cursor-pointer transition-colors ${skillType === 'MANDATORY'
                                        ? 'bg-blue-50 border-blue-200 text-blue-700 font-medium'
                                        : 'bg-green-50 border-green-200 text-green-700 font-medium'
                                        }`}
                                    {...register(`skills.${index}.type` as const)}
                                />
                            </div>

                            <div className="col-span-1">
                                <div className="flex items-center  gap-1">
                                    <Controller
                                        name={`skills.${index}.importanceWeight`}
                                        control={control}
                                        render={({ field }) => (
                                            <Input
                                                {...field}
                                                value={Number.isNaN(field.value) ? '' : field.value}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={3}
                                                showCounter={false}
                                                placeholder="1 a 100"
                                                aria-label={`Peso da skill ${index + 1}`}
                                                aria-required="true"
                                                error={skillErr?.importanceWeight?.message}
                                                className={`w-16 text-center ${skillErr?.importanceWeight ? 'border-red-400' : ''}`}
                                                onChange={(event) => {
                                                    const value = event.target.value;
                                                    if (value === '') {
                                                        field.onChange(NaN);
                                                    } else if (/^[1-9]\d{0,2}$/.test(value) && Number(value) <= 100) {
                                                        const otherWeights = watchedSkills.reduce((total, skill, skillIndex) =>
                                                            total + (skillIndex !== index && Number.isFinite(skill.importanceWeight) ? skill.importanceWeight : 0), 0);
                                                        if (otherWeights + Number(value) <= 100) {
                                                            field.onChange(Number(value));
                                                        }
                                                    }
                                                }}
                                            />
                                        )}
                                    />
                                    <span className="text-sm font-medium text-slate-600">%</span>
                                </div>
                            </div>

                            <div className="col-span-2">
                                <Select
                                    options={MIN_LEVEL_OPTIONS}
                                    aria-label={`Nível mínimo da skill ${index + 1}`}
                                    aria-required="true"
                                    error={skillErr?.minLevel?.message}
                                    {...register(`skills.${index}.minLevel` as const)}
                                />
                            </div>
                            <div className="col-span-4">
                                <Controller
                                    name={`skills.${index}.description`}
                                    control={control}
                                    render={({ field: descriptionField }) => (
                                        <Input
                                            type="text"
                                            placeholder="Descrição"
                                            error={skillErr?.description?.message}
                                            maxLength={VAGA_FIELD_LIMITS.skillDescription}
                                            showCounter={false}
                                            onFocus={() => setActiveDescriptionId(field.id)}
                                            {...descriptionField}
                                        />
                                    )}
                                />
                            </div>

                            <div className="col-span-1 flex items-center justify-center gap-2 pt-1">
                                <button type="button" onClick={() => remove(index)} className="text-xs text-red-400 hover:text-red-600 transition-colors" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div id="skills-error" tabIndex={-1} aria-invalid={!!skillsErrorMsg} className="flex flex-col gap-2 mt-2">
                <p className="text-xs text-slate-600" aria-live="polite">
                    Total dos pesos: {totalWeight}%. A soma dos pesos das skills deve ser exatamente 100%.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => append({ name: "", type: "MANDATORY", minLevel: "BASIC", importanceWeight: 1, description: "" })}
                        disabled={totalWeight >= 100}
                        className="text-blue-600 border-blue-600 hover:bg-blue-50"
                    >
                        + Adicionar Skill
                    </Button>
                </div>
                <ErrorMsg msg={skillsErrorMsg} />
            </div>
        </fieldset>

        {isSkillModalOpen && (
            <SkillFormModal
                initial={{}}
                existingSkills={skillCatalog}
                saving={createMutation.isPending}
                onSave={onSkillSave}
                onClose={() => setIsSkillModalOpen(false)}
            />
        )}
        </>
    );
}
