import { z } from "zod";

export const VAGA_LIMITS = {
    VACANCY_CODE: 50,
    TITLE: 255,
    DESCRIPTION: 2000,
    REQUIREMENTS: 2000,
    RECRUITER: 255,
    NOTES: 1000,
    SKILL_DESCRIPTION: 255,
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
    description: z
        .string()
        .max(VAGA_LIMITS.SKILL_DESCRIPTION, `A descrição da skill deve ter no máximo ${VAGA_LIMITS.SKILL_DESCRIPTION} caracteres`)
        .optional(),
});

export const vagaSchema = z.object({
    vacancyCode: z
        .string({ required_error: "Código da vaga é obrigatório" })
        .min(1, "Código da vaga é obrigatório")
        .max(VAGA_LIMITS.VACANCY_CODE, `Código da vaga deve ter no máximo ${VAGA_LIMITS.VACANCY_CODE} caracteres`),
    title: z
        .string({ required_error: "Título da vaga é obrigatório" })
        .min(1, "Título da vaga é obrigatório")
        .max(VAGA_LIMITS.TITLE, `Título da vaga deve ter no máximo ${VAGA_LIMITS.TITLE} caracteres`),
    projectId: z.string({ required_error: "Selecione o projeto" }).min(1, "Selecione o projeto"),
    squadId: z.string({ required_error: "Selecione a squad" }).min(1, "Selecione a squad"),
    experienceLevel: z.enum(["JUNIOR", "PLENO", "SENIOR", "ESPECIALISTA"], {
        required_error: "O nível de experiência é obrigatório",
        invalid_type_error: "Selecione um nível válido",
    }),
    modality: z.string({ required_error: "A modalidade é obrigatória" }).trim().min(1, "A modalidade é obrigatória"),
    description: z
        .string()
        .max(VAGA_LIMITS.DESCRIPTION, `Descrição da vaga deve ter no máximo ${VAGA_LIMITS.DESCRIPTION} caracteres`)
        .optional(),
    requirements: z
        .string()
        .max(VAGA_LIMITS.REQUIREMENTS, `Requisitos devem ter no máximo ${VAGA_LIMITS.REQUIREMENTS} caracteres`)
        .optional(),
    recruiter: z
        .string({ required_error: "Informe o recrutador responsável" })
        .trim().min(1, "Informe o recrutador responsável")
        .max(VAGA_LIMITS.RECRUITER, `Recrutador deve ter no máximo ${VAGA_LIMITS.RECRUITER} caracteres`),
    estimatedAllocationWeeks: z.coerce.number({
        required_error: "A alocação estimada é obrigatória",
        invalid_type_error: "Insira um número válido para as semanas",
    }).min(0, "Deve ser zero ou maior"),
    status: z.enum(["OPEN", "SCREENING", "ALLOCATING", "FILLED", "CLOSED", "CANCELLED"], {
        required_error: "O status da vaga é obrigatório",
    }),
    notes: z
        .string()
        .max(VAGA_LIMITS.NOTES, `Anotações internas devem ter no máximo ${VAGA_LIMITS.NOTES} caracteres`)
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
