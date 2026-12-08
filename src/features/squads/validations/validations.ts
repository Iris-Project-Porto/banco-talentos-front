import { z } from "zod";

export const SQUAD_LIMITS = {
    NAME: 255,
    DESCRIPTION: 500,
    PORTO_COORDINATOR: 255,
    PROJECT_MANAGER: 255,
} as const;

function normalizeSquadName(name: string) {
    return name.trim().toLowerCase();
}

const squadBaseSchema = z.object({
    name: z
        .string({ required_error: "O nome da squad é obrigatório" })
        .trim()
        .min(1, "O nome da squad é obrigatório")
        .max(SQUAD_LIMITS.NAME, `O nome da squad deve ter no máximo ${SQUAD_LIMITS.NAME} caracteres`),
    description: z
        .string({ required_error: "A descrição é obrigatória" })
        .trim()
        .min(1, "A descrição é obrigatória")
        .max(SQUAD_LIMITS.DESCRIPTION, `A descrição deve ter no máximo ${SQUAD_LIMITS.DESCRIPTION} caracteres`),
    portoCoordinator: z
        .string({ required_error: "Coordenador Porto é obrigatório" })
        .trim()
        .min(1, "Coordenador Porto é obrigatório")
        .max(SQUAD_LIMITS.PORTO_COORDINATOR, `Coordenador Porto deve ter no máximo ${SQUAD_LIMITS.PORTO_COORDINATOR} caracteres`),
    projectManager: z
        .string({ required_error: "Gerente de Projeto é obrigatório" })
        .trim()
        .min(1, "Gerente de Projeto é obrigatório")
        .max(SQUAD_LIMITS.PROJECT_MANAGER, `Gerente de Projeto deve ter no máximo ${SQUAD_LIMITS.PROJECT_MANAGER} caracteres`),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    recursos: z
        .array(
            z.object({
                id: z.string(),
                name: z.string(),
                email: z.string().optional(),
                jobTitle: z.string().optional(),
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
