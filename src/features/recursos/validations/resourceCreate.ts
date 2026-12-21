import { z } from "zod";

export const resourceCreateSchema = z.object({
    name: z.string({ required_error: "Nome é obrigatório" }).trim().min(1, "Nome é obrigatório").max(120, "Nome deve ter no máximo 120 caracteres"),
    email: z
        .string({ required_error: "E-mail é obrigatório" })
        .trim()
        .min(1, "E-mail é obrigatório")
        .max(254, "E-mail deve ter no máximo 254 caracteres")
        .email("E-mail inválido"),
       
    groupId: z.string({ required_error: "Grupo é obrigatório" }).min(1, "Selecione o grupo"),
});

export type ResourceCreateFormData = z.input<typeof resourceCreateSchema>;
export type ResourceCreatePayload = z.output<typeof resourceCreateSchema>;
