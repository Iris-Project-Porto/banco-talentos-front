import { Squad } from "@/features/squads/types/types";
import { z } from "zod";

export const PROJECT_LIMITS = {
    NAME: 255,
    DESCRIPTION: 500,
} as const;

export function normalizeProjectName(name: string) {
    return name.trim().toLowerCase();
}

export const projectSchema = z.object({
    name: z
        .string({ required_error: "Nome do projeto é obrigatório" })
        .trim()
        .min(1, "Nome do projeto é obrigatório")
        .max(PROJECT_LIMITS.NAME, `Nome deve ter no máximo ${PROJECT_LIMITS.NAME} caracteres`),
    description: z
        .string({ required_error: "Descrição é obrigatória" })
        .trim()
        .min(1, "Descrição é obrigatória")
        .max(PROJECT_LIMITS.DESCRIPTION, `Descrição deve ter no máximo ${PROJECT_LIMITS.DESCRIPTION} caracteres`),
        squads: z.array(z.custom<Squad>()).default([]),
});

export function createProjectSchema(
    existingProjects: { id: string; name: string }[],
    editingId?: string,
) {
    return projectSchema.superRefine((data, ctx) => {
        const normalized = normalizeProjectName(data.name);
        const hasDuplicate = existingProjects.some(
            (project) => project.id !== editingId && normalizeProjectName(project.name) === normalized,
        );

        if (hasDuplicate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Já existe um projeto cadastrado com este nome.",
                path: ["name"],
            });
        }
    });
}

export const projectEditSchema = projectSchema.extend({
    status: z.enum(["ACTIVE", "INACTIVE"]),
});

export function createProjectEditSchema(
    existingProjects: { id: string; name: string }[],
    editingId?: string,
) {
    return projectEditSchema.superRefine((data, ctx) => {
        const normalized = normalizeProjectName(data.name);
        const hasDuplicate = existingProjects.some(
            (project) => project.id !== editingId && normalizeProjectName(project.name) === normalized,
        );

        if (hasDuplicate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Já existe um projeto cadastrado com este nome.",
                path: ["name"],
            });
        }
    });
}

export type ProjectFormData = z.infer<typeof projectSchema>;
export type ProjectFormInput = z.input<typeof projectSchema>;
export type ProjectEditFormData = z.infer<typeof projectEditSchema>;
export type ProjectEditFormInput = z.input<typeof projectEditSchema>;
