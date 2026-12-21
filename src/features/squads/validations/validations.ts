import { z } from "zod";

export const SQUAD_FIELD_LIMITS = {
    name: 80,
    coordinator: 120,
    projectManager: 120,
    jobTitle: 100,
} as const;

function normalizeSquadName(name: string) {
    return name.trim().toLowerCase();
}

const squadBaseSchema = z.object({
    name: z
        .string({ required_error: "O nome da squad é obrigatório" })
        .trim()
        .max(SQUAD_FIELD_LIMITS.name, `O nome da squad deve ter no máximo ${SQUAD_FIELD_LIMITS.name} caracteres`)
        .min(1, "O nome da squad é obrigatório"),
    description: z
        .string({ required_error: "A descrição é obrigatória" })
        .trim()
        .max(500, "A descrição deve ter no máximo 500 caracteres"),
    portoCoordinator: z
        .string({ required_error: "Coordenador Porto é obrigatório" })
        .trim()
        .max(SQUAD_FIELD_LIMITS.coordinator, `Coordenador Porto deve ter no máximo ${SQUAD_FIELD_LIMITS.coordinator} caracteres`)
        .min(1, "Coordenador Porto é obrigatório"),
    projectManager: z
        .string({ required_error: "Gerente de Projeto é obrigatório" })
        .trim()
        .max(SQUAD_FIELD_LIMITS.projectManager, `Gerente de Projeto deve ter no máximo ${SQUAD_FIELD_LIMITS.projectManager} caracteres`)
        .min(1, "Gerente de Projeto é obrigatório"),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    recursos: z
        .array(
            z.object({
                id: z.string(),
                name: z.string(),
                email: z.string().optional(),
                jobTitle: z.string()
                    .max(SQUAD_FIELD_LIMITS.jobTitle, `Cargo/Função deve ter no máximo ${SQUAD_FIELD_LIMITS.jobTitle} caracteres`)
                    .optional(),
            }),
        )
        .optional(),
});

export const squadSchema = squadBaseSchema;

export function createSquadSchema(
    existingSquads: { id: string; name: string }[],
    editingId?: string,
) {
    return squadBaseSchema.superRefine((data, ctx) => {
        const normalized = normalizeSquadName(data.name);
        const hasDuplicate = existingSquads.some(
            (squad) => squad.id !== editingId && normalizeSquadName(squad.name) === normalized,
        );

        if (hasDuplicate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Já existe uma squad cadastrada com este nome.",
                path: ["name"],
            });
        }
    });
}

export type SquadFormData = z.infer<typeof squadSchema>;
export type SquadFormInput = z.input<typeof squadSchema>;
