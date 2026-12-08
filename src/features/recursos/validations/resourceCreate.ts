import { z } from "zod";

export const RESOURCE_CREATE_LIMITS = {
    NAME: 255,
    EMAIL: 255,
} as const;

export const resourceCreateSchema = z.object({
    name: z
        .string({ required_error: "Nome é obrigatório" })
        .trim()
        .min(1, "Nome é obrigatório")
        .max(RESOURCE_CREATE_LIMITS.NAME, `Nome deve ter no máximo ${RESOURCE_CREATE_LIMITS.NAME} caracteres`),
    email: z
        .string({ required_error: "E-mail é obrigatório" })
        .trim()
        .min(1, "E-mail é obrigatório")
        .max(RESOURCE_CREATE_LIMITS.EMAIL, `E-mail deve ter no máximo ${RESOURCE_CREATE_LIMITS.EMAIL} caracteres`)
        .email("E-mail inválido"),
    groupId: z.string({ required_error: "Grupo é obrigatório" }).min(1, "Selecione o grupo"),
});

export type ResourceCreateFormData = z.input<typeof resourceCreateSchema>;
export type ResourceCreatePayload = z.output<typeof resourceCreateSchema>;
