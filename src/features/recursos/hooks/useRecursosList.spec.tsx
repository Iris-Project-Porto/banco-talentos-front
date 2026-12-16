import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { useRecursosList, hasProfileFilters, deriveStatusRecurso } from "./useRecursosList";
import { profilesApi } from "@/features/profiles";
import { projectsApi } from "@/features/projects/api/projects.api";
import { EMPTY_PROFILE_FILTERS } from "../types/profileFilters";

vi.mock("@/features/profiles", async () => {
    const actual = await vi.importActual<typeof import("@/features/profiles")>("@/features/profiles");
    return {
        ...actual,
        profilesApi: {
            getAtivos: vi.fn(),
            getInativos: vi.fn(),
            getAllProfiles: vi.fn(),
        },
    };
});

vi.mock("@/features/projects/api/projects.api", () => ({
    projectsApi: {
        getActive: vi.fn(),
    },
}));

const wrapperFactory = (initialEntries = ["/admin/talentos"]) => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
        </QueryClientProvider>
    );
};

describe("Hook useRecursosList", () => {
    const mockProfiles = [
        {
            id: "1",
            name: "Carlos Ramos",
            email: "carlos@vilt-group.com",
            status: "ACTIVE",
            resourceStatus: "AVAILABLE",
            registrationStatus: "NOT_REQUIRED",
            projectManagerName: "Maria Silva",
            allocationProjectId: undefined,
            billable: true,
            portoOnboarding: false,
            projectEntryDate: "2025-07-10",
        },
        {
            id: "2",
            name: "Ana Costa",
            email: "ana@vilt-group.com",
            status: "ACTIVE",
            resourceStatus: "ALLOCATED",
            registrationStatus: "REQUESTED_VIA_TICKET",
            projectManagerName: "João Pedro",
            allocationProjectId: undefined,
            billable: false,
            portoOnboarding: true,
            projectEntryDate: "2025-08-01",
        },
        {
            id: "3",
            name: "Rui Santos",
            email: "rui@vilt-group.com",
            status: "ACTIVE",
            resourceStatus: "ALLOCATED",
            registrationStatus: "RELEASED",
            projectManagerName: "Maria Silva",
            allocationProjectId: "p2",
            billable: true,
            portoOnboarding: true,
            projectEntryDate: "2025-06-15",
        },
    ];

    const mockInactiveProfiles = [
        {
            id: "4",
            name: "Ana Inativa",
            email: "ana.inativa@vilt-group.com",
            status: "INACTIVE",
            resourceStatus: "AVAILABLE",
        },
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(profilesApi.getAtivos).mockResolvedValue({
            content: mockProfiles,
            totalPages: 1,
            totalElements: 3,
        } as never);
        vi.mocked(profilesApi.getInativos).mockResolvedValue({
            content: mockInactiveProfiles,
            totalPages: 1,
            totalElements: 1,
        } as never);
        vi.mocked(projectsApi.getActive).mockResolvedValue({
            content: [
                { id: "p1", name: "Plataforma Digital" },
                { id: "p2", name: "Portal Cliente" },
            ],
            totalPages: 1,
            totalElements: 2,
        } as never);
    });

    it("deve carregar os perfis da API e montar projetos", async () => {
        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });

        expect(result.current.isLoading).toBe(true);

        await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
        });

        expect(result.current.profiles).toHaveLength(3);
        expect(result.current.profiles.map((profile) => profile.name)).toEqual([
            "Ana Costa",
            "Carlos Ramos",
            "Rui Santos",
        ]);
        await waitFor(() => {
            expect(result.current.projects).toEqual([
                { id: "p1", name: "Plataforma Digital" },
                { id: "p2", name: "Portal Cliente" },
            ]);
        });
        expect(profilesApi.getAtivos).toHaveBeenCalledWith(0, 1000, undefined);
    });

    it("deve carregar os perfis inativos quando a visualização for selecionada", async () => {
        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => result.current.setViewActive(false));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(profilesApi.getInativos).toHaveBeenCalledWith(0, 1000, undefined);
        expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Ana Inativa"]);
        expect(result.current.totalElements).toBe(1);
    });

    it("deve buscar perfis novamente ao abrir a aba de cadastro pendente", async () => {
        vi.mocked(profilesApi.getAllProfiles).mockResolvedValue({
            content: [{
                id: "pending-1",
                name: "Recurso Pendente",
                status: "INACTIVE",
                resourceStatus: "PENDING_REGISTRATION",
            }],
            totalPages: 1,
            totalElements: 1,
        } as never);

        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => result.current.setStatusTab("PENDING_REGISTRATION"));

        await waitFor(() => {
            expect(profilesApi.getAllProfiles).toHaveBeenCalledWith(
                0,
                1000,
                undefined,
                "PENDING_REGISTRATION",
            );
            expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Recurso Pendente"]);
        });
    });

    it("deve aplicar filtro por nome somente após applyFilters", async () => {
        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => {
            result.current.setFilter("nome", "Ana");
        });
        expect(result.current.profiles).toHaveLength(3);

        act(() => {
            result.current.applyFilters();
        });

        expect(result.current.profiles).toHaveLength(1);
        expect(result.current.profiles[0].name).toBe("Ana Costa");
        expect(result.current.totalElements).toBe(1);
    });

    it("deve filtrar por status do recurso e billable", async () => {
        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => {
            result.current.setFilter("statusRecurso", "ALLOCATED");
            result.current.setFilter("billable", "true");
        });
        act(() => {
            result.current.applyFilters();
        });

        expect(result.current.profiles).toHaveLength(1);
        expect(result.current.profiles[0].name).toBe("Rui Santos");
    });

    it("deve limpar filtros aplicados", async () => {
        const { result } = renderHook(() => useRecursosList(), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => {
            result.current.setFilter("statusRecurso", "AVAILABLE");
        });
        act(() => {
            result.current.applyFilters();
        });
        expect(result.current.profiles).toHaveLength(1);

        act(() => {
            result.current.clearFilters();
        });

        expect(result.current.filters).toEqual(EMPTY_PROFILE_FILTERS);
        expect(result.current.profiles).toHaveLength(3);
    });

    it("deve ler skill da URL e repassar para a API", async () => {
        const { result } = renderHook(() => useRecursosList(), {
            wrapper: wrapperFactory(["/admin/talentos?skill=React"]),
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.skillParam).toBe("React");
        expect(profilesApi.getAtivos).toHaveBeenCalledWith(0, 1000, "React");
    });

    it("deve aplicar Disponível automaticamente ao abrir a URL do Dashboard", async () => {
        const { result } = renderHook(() => useRecursosList(), {
            wrapper: wrapperFactory(["/admin/talentos?statusRecurso=AVAILABLE"]),
        });

        expect(result.current.filters.statusRecurso).toBe("AVAILABLE");
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Carlos Ramos"]);
        expect(result.current.totalElements).toBe(1);
    });

    it("deve ignorar um status inválido na URL", async () => {
        const { result } = renderHook(() => useRecursosList(), {
            wrapper: wrapperFactory(["/admin/talentos?statusRecurso=INVALID"]),
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.filters.statusRecurso).toBe("");
        expect(result.current.totalElements).toBe(3);
    });

    it("deve acompanhar o status da URL sem remontar a lista e voltar à primeira página", async () => {
        const { result } = renderHook(() => ({
            ...useRecursosList(),
            navigate: useNavigate(),
        }), { wrapper: wrapperFactory() });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => result.current.setPage(1));
        act(() => result.current.navigate("/admin/talentos?statusRecurso=AVAILABLE"));

        expect(result.current.filters.statusRecurso).toBe("AVAILABLE");
        expect(result.current.page).toBe(0);
        expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Carlos Ramos"]);

        act(() => result.current.navigate("/admin/talentos"));
        expect(result.current.filters.statusRecurso).toBe("");
        expect(result.current.totalElements).toBe(3);
    });

    it("deve atualizar o status aplicado na URL e limpar status e skill juntos", async () => {
        const { result } = renderHook(() => ({
            ...useRecursosList(),
            search: useLocation().search,
        }), {
            wrapper: wrapperFactory(["/admin/talentos?statusRecurso=AVAILABLE&skill=React&origem=dashboard"]),
        });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => result.current.setFilter("statusRecurso", "ALLOCATED"));
        expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Carlos Ramos"]);
        act(() => result.current.applyFilters());
        expect(new URLSearchParams(result.current.search).get("statusRecurso")).toBe("ALLOCATED");
        expect(result.current.profiles.map((profile) => profile.name)).toEqual(["Ana Costa", "Rui Santos"]);

        act(() => result.current.clearFilters());
        expect(result.current.filters).toEqual(EMPTY_PROFILE_FILTERS);
        expect(result.current.skillParam).toBe("");
        expect(result.current.search).toBe("?origem=dashboard");
        await waitFor(() => expect(result.current.totalElements).toBe(3));
    });
});

describe("deriveStatusRecurso", () => {
    it("deve preferir resourceStatus persistido", () => {
        expect(deriveStatusRecurso({ id: "1", status: "ACTIVE", resourceStatus: "AVAILABLE" })).toBe("AVAILABLE");
        expect(deriveStatusRecurso({ id: "2", status: "ACTIVE", resourceStatus: "ALLOCATED" })).toBe("ALLOCATED");
    });

    it("deve ignorar perfil sem resourceStatus", () => {
        expect(deriveStatusRecurso({ id: "1", status: "ACTIVE", registrationStatus: "NOT_REQUIRED" })).toBeUndefined();
        expect(deriveStatusRecurso({ id: "2", status: "ACTIVE", registrationStatus: "REQUESTED_VIA_TICKET" })).toBeUndefined();
        expect(deriveStatusRecurso({ id: "3", status: "ACTIVE", registrationStatus: "RELEASED" })).toBeUndefined();
    });

    it("deve identificar cadastro pendente", () => {
        expect(deriveStatusRecurso({ id: "1", status: "INACTIVE", resourceStatus: "PENDING_REGISTRATION" })).toBe("PENDING_REGISTRATION");
        expect(deriveStatusRecurso({ id: "2", status: "ACTIVE", resourceStatus: "PENDING_REGISTRATION" })).toBe("PENDING_REGISTRATION");
    });
});

describe("hasProfileFilters", () => {
    it("deve retornar false para filtros vazios", () => {
        expect(hasProfileFilters(EMPTY_PROFILE_FILTERS)).toBe(false);
    });

    it("deve retornar true quando houver algum filtro preenchido", () => {
        expect(hasProfileFilters({ ...EMPTY_PROFILE_FILTERS, statusRecurso: "AVAILABLE" })).toBe(true);
        expect(hasProfileFilters({ ...EMPTY_PROFILE_FILTERS, nome: "  Ana  " })).toBe(true);
    });
});