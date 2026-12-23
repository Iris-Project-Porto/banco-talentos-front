import { describe, it, expect } from 'vitest';
import { jobSkillSchema, vagaSchema } from './validations';

describe('Vagas Validations', () => {
    const dadosBase = {
        title: "Desenvolvedor React",
        projectId: "proj-123",
        squadId: "sq-123",
        experienceLevel: "PLENO",
        modality: "REMOTO",
        recruiter: "Maria Silva",
        estimatedAllocationWeeks: 12,
        status: "OPEN",
        openingDate: "2024-01-01",
        skills: [
            { name: "React", type: "MANDATORY", minLevel: "BASIC", importanceWeight: 100 },
        ],
    };

    it('deve aprovar dados de vaga válidos', () => {
        const result = vagaSchema.safeParse(dadosBase);
        expect(result.success).toBe(true);
    });

    it('deve rejeitar semanas de alocação negativas', () => {
        const result = vagaSchema.safeParse({
            ...dadosBase,
            estimatedAllocationWeeks: -5
        });
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0].message).toBe("Informe entre 1 e 260 semanas");
        }
    });

    it('deve validar os limites dos campos de texto da vaga', () => {
        const atLimits = vagaSchema.safeParse({
            ...dadosBase,
            title: "T".repeat(120),
            recruiter: "R".repeat(120),
            description: "D".repeat(5000),
            notes: "N".repeat(2000),
        });
        expect(atLimits.success).toBe(true);

        const overTitleLimit = vagaSchema.safeParse({ ...dadosBase, title: "T".repeat(121) });
        const overRecruiterLimit = vagaSchema.safeParse({ ...dadosBase, recruiter: "R".repeat(121) });
        const overDescriptionLimit = vagaSchema.safeParse({ ...dadosBase, description: "D".repeat(5001) });
        const overNotesLimit = vagaSchema.safeParse({ ...dadosBase, notes: "N".repeat(2001) });

        expect(overTitleLimit.success).toBe(false);
        expect(overRecruiterLimit.success).toBe(false);
        expect(overDescriptionLimit.success).toBe(false);
        expect(overNotesLimit.success).toBe(false);
    });

    it('deve aceitar semanas opcionais e validar inteiros de 1 a 260 quando preenchidas', () => {
        for (const weeks of ["", 1, 260]) {
            expect(vagaSchema.safeParse({ ...dadosBase, estimatedAllocationWeeks: weeks }).success).toBe(true);
        }

        for (const weeks of [0, -1, 261, 1.5]) {
            expect(vagaSchema.safeParse({ ...dadosBase, estimatedAllocationWeeks: weeks }).success).toBe(false);
        }
    });

    it('deve aceitar descrição de skill até 500 caracteres e rejeitar conteúdo maior', () => {
        const skill = {
            name: "React",
            type: "MANDATORY",
            minLevel: "BASIC",
            importanceWeight: 100,
        };

        expect(jobSkillSchema.safeParse({ ...skill, description: "D".repeat(500) }).success).toBe(true);
        expect(jobSkillSchema.safeParse({ ...skill, description: "D".repeat(501) }).success).toBe(false);
    });

    it('deve rejeitar um nível de experiência inválido', () => {
        const result = vagaSchema.safeParse({
            ...dadosBase,
            experienceLevel: "ESTAGIARIO"
        });
        expect(result.success).toBe(false);
    });

    it('deve forçar a urgência como falsa por defeito', () => {
        const result = vagaSchema.safeParse(dadosBase);
        if (result.success) {
            expect(result.data.isUrgent).toBe(false);
        }
    });

    describe('RN02 - isResourceAllocated helper', () => {
        it('deve identificar recursos com status allocated', async () => {
            const { isResourceAllocated } = await import('../types/types');

            expect(isResourceAllocated('allocated')).toBe(true);
            expect(isResourceAllocated('ALLOCATED')).toBe(true);
            expect(isResourceAllocated('Allocated')).toBe(true);

            expect(isResourceAllocated('available')).toBe(false);
            expect(isResourceAllocated('waiting')).toBe(false);
            expect(isResourceAllocated(undefined)).toBe(false);
            expect(isResourceAllocated('')).toBe(false);
        });
    });
});