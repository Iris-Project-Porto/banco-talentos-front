import { z } from "zod";

export const VAGA_FIELD_LIMITS = {
    title: 120,
    recruiter: 120,
    estimatedAllocationWeeks: { min: 1, max: 260 },
    skillDescription: 500,
    description: 5000,
    notes: 2000,
    allocationRole: 100,
} as const;

export const jobSkillSchema = z.object({
    name: z.string().trim().min(1, "O nome da skill é obrigatório"),
    type: z.enum(["MANDATORY", "DESIRABLE"]),
    minLevel: z.enum(["BASIC", "INTERMEDIATE", "ADVANCED", "SPECIALIST"]),
    importanceWeight: z.coerce.number({
        invalid_type_error: 'Informe um peso inteiro de 1 a 100',
    }).int('Informe um peso inteiro de 1 a 100')
        .min(1, 'Informe um peso inteiro de 1 a 100')
        .max(100, 'Informe um peso inteiro de 1 a 100'),
    description: z.string()
        .max(VAGA_FIELD_LIMITS.skillDescription, `A descrição da skill deve ter no máximo ${VAGA_FIELD_LIMITS.skillDescription} caracteres`)
        .optional(),
});

export const vagaSchema = z.object({
    title: z.string({ required_error: "Título da vaga é obrigatório" })
        .trim()
        .min(1, "Título da vaga é obrigatório")
        .max(VAGA_FIELD_LIMITS.title, `Título da vaga deve ter no máximo ${VAGA_FIELD_LIMITS.title} caracteres`),
    projectId: z.string({ required_error: "Selecione o projeto" }).min(1, "Selecione o projeto"),
    squadId: z.string({ required_error: "Selecione a squad" }).min(1, "Selecione a squad"),
    experienceLevel: z.enum(["JUNIOR", "PLENO", "SENIOR", "ESPECIALISTA"], {
        required_error: "O nível de experiência é obrigatório",
        invalid_type_error: "Selecione um nível válido",
    }),
    modality: z.string({ required_error: "A modalidade é obrigatória" }).trim().min(1, "A modalidade é obrigatória"),
    description: z.string()
        .max(VAGA_FIELD_LIMITS.description, `A descrição da vaga deve ter no máximo ${VAGA_FIELD_LIMITS.description} caracteres`)
        .optional(),
    requirements: z.string().optional(),
    recruiter: z.string({ required_error: "Informe o recrutador responsável" })
        .trim()
        .min(1, "Informe o recrutador responsável")
        .max(VAGA_FIELD_LIMITS.recruiter, `Recrutador deve ter no máximo ${VAGA_FIELD_LIMITS.recruiter} caracteres`),
    estimatedAllocationWeeks: z.preprocess(
        (value) => value === "" || value == null ? undefined : Number(value),
        z.number({ invalid_type_error: "Insira um número válido para as semanas" })
            .int("As semanas devem ser um número inteiro")
            .min(VAGA_FIELD_LIMITS.estimatedAllocationWeeks.min, `Informe entre ${VAGA_FIELD_LIMITS.estimatedAllocationWeeks.min} e ${VAGA_FIELD_LIMITS.estimatedAllocationWeeks.max} semanas`)
            .max(VAGA_FIELD_LIMITS.estimatedAllocationWeeks.max, `Informe entre ${VAGA_FIELD_LIMITS.estimatedAllocationWeeks.min} e ${VAGA_FIELD_LIMITS.estimatedAllocationWeeks.max} semanas`)
            .optional(),
    ),
    status: z.enum(["OPEN", "SCREENING", "ALLOCATING", "FILLED", "CLOSED", "CANCELLED"], {
        required_error: "O status da vaga é obrigatório",
    }),
    notes: z.string()
        .max(VAGA_FIELD_LIMITS.notes, `Anotações internas devem ter no máximo ${VAGA_FIELD_LIMITS.notes} caracteres`)
        .optional(),
    openingDate: z.string({ required_error: "A data de abertura é obrigatória" }).trim().min(1, "A data de abertura é obrigatória"),
    closingDate: z.string().optional(),
    isUrgent: z.boolean().default(false),
    skills: z.array(jobSkillSchema).min(1, "O campo skills é obrigatório")
        .refine((skills) => skills.reduce((total, skill) => total + (Number.isFinite(skill.importanceWeight) ? skill.importanceWeight : 0), 0) === 100, {
            message: "A soma dos pesos das skills deve ser exatamente 100%",
        }),
}).refine((data) => {
    if (!data.skills?.length) return true;
    const names = data.skills.map((s) => s.name).filter(Boolean);
    return new Set(names).size === names.length;
}, {
    message: "As skills não podem ter nomes duplicados.",
    path: ["skills"],
});

export type VagaFormData = z.infer<typeof vagaSchema>;
