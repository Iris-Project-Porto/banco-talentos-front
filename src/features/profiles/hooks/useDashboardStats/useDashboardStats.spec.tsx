import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDashboardStats } from './useDashboardStats';
import { profilesApi } from '../../api/profiles.api';

vi.mock('../../api/profiles.api', () => ({
    profilesApi: {
        getDashboard: vi.fn(),
        getAllProfiles: vi.fn(),
        getAtivos: vi.fn(),
    }
}));

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } }
    });
    return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
};

describe('Hook useDashboardStats', () => {
    const mockDashData = {
        total: 10,
        ativos: 8,
        pendentes: 2,
        skillsCount: 15,
        topSkillsByProficiency: [
            { name: "React", score: 90 },
            { name: "TypeScript", score: 80 }
        ],
        levelCount: {
            Jr: 1,
            Pleno: 2,
            Sr: 1
        }
    };

    const mockAllProfiles = [
        { id: "1", allocationStatus: "Disponível (Bench)", nivel: "Jr", levelOverride: null },
        { id: "2", allocationStatus: "Alocado Integral (100%)", nivel: "Pleno", levelOverride: null },
        { id: "3", allocationStatus: "Disponível (Bench)", nivel: "Jr", levelOverride: "Sr" },
        { id: "4", allocationStatus: "Em Transição (saindo de projeto)", nivel: "Pleno", levelOverride: null }
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(profilesApi.getDashboard).mockResolvedValue(mockDashData);
        vi.mocked(profilesApi.getAllProfiles).mockResolvedValue({ content: mockAllProfiles } as any);
        vi.mocked(profilesApi.getAtivos).mockResolvedValue({
            content: [
                { id: "1", resourceStatus: "AVAILABLE" },
                { id: "2", resourceStatus: "ALLOCATED" },
                { id: "3", resourceStatus: "AVAILABLE" },
            ],
        } as any);
    });

    it('deve indicar loading enquanto as chamadas estão em curso', () => {
        const { result } = renderHook(() => useDashboardStats(), { wrapper: createWrapper() });
        expect(result.current.loading).toBe(true);
        expect(result.current.stats).toBeNull();
    });

    it('deve agregar corretamente as contagens de alocação e níveis ao terminar de carregar', async () => {
        const { result } = renderHook(() => useDashboardStats(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current.allProfilesLength).toBe(3);

        const stats = result.current.stats!;
        expect(stats).not.toBeNull();
        expect(stats.alocacaoMap['Disponível']).toBe(2);
        expect(stats.alocacaoMap['Alocado']).toBe(1);
        expect(stats.disponiveisBench).toBe(2);
        expect(stats.recursosDisponiveis).toBe(2);
        expect(stats.recursosAlocados).toBe(1);

        expect(stats.nivelCalculado).toEqual({
            Jr: 1,
            Pleno: 2,
            Sr: 1
        });
    });

    it('deve mapear corretamente as top skills por proficiência', async () => {
        const { result } = renderHook(() => useDashboardStats(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current.stats!.skillsToRender).toEqual(mockDashData.topSkillsByProficiency);
        expect(result.current.stats!.maxSkill).toBe(90);
    });
});