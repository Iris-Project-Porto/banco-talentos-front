import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AxiosHeaders } from "axios";
import toast from "react-hot-toast";
import { http } from "@/lib/axios";
import Squads from "./Squads";
import Vagas from "./Vagas";
import Projetos from "./Projetos";
import BancoTalentos from "./BancoTalentos";
import TalentoDetalhe from "./TalentoDetalhe";

// Simula apenas as requisições: páginas, botões e modais são os componentes reais.
vi.mock("@/lib/axios", async (importOriginal) => ({
    ...await importOriginal<typeof import("@/lib/axios")>(),
    http: { get: vi.fn(), delete: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() },
}));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

const profile = { id: "recurso-1", name: "Pessoa A", status: "ACTIVE", resourceStatus: "AVAILABLE", hasClientMachine: true };
const vaga = { title: "Vaga A", status: "OPEN", active: true, experienceLevel: "SENIOR", modality: "REMOTO", skills: [], openingDate: "2026-01-01" };
const lists: Record<string, { id: string; [key: string]: unknown }[]> = {
    "/v1/admin/squads/active": [
        { id: "squad-1", name: "Squad A", active: true },
        { id: "squad-2", name: "Squad B", active: true },
    ],
    "/v1/admin/projects/active": [
        { id: "projeto-1", name: "Projeto A", active: true, createdAt: "2026-01-01" },
        { id: "projeto-2", name: "Projeto B", active: true, createdAt: "2026-01-01" },
    ],
    "/v1/admin/job-postings/active": [{ ...vaga, id: "vaga-1" }, { ...vaga, id: "vaga-2", title: "Vaga B" }],
    "/v1/admin/profiles/active": [profile, { ...profile, id: "recurso-2", name: "Pessoa B" }],
    "/v1/admin/profiles/recurso-1/equipments": [
        { id: "maquina-1", tag: "NOTE-A", status: "IN_USE" },
        { id: "maquina-2", tag: "NOTE-B", status: "IN_USE" },
    ],
};

const cases = [
    { kind: "squad", Page: Squads, name: "Squad B", endpoint: "/v1/admin/squads/cleaning_delete/squad-2" },
    { kind: "vaga", Page: Vagas, name: "Vaga B", endpoint: "/v1/admin/job-postings/cleaning_delete/vaga-2" },
    { kind: "projeto", Page: Projetos, name: "Projeto B", endpoint: "/v1/admin/projects/cleaning_delete/projeto-2" },
    { kind: "recurso", Page: BancoTalentos, name: "Pessoa B", endpoint: "/v1/admin/cleaning_delete/recurso-2" },
    { kind: "máquina", Page: TalentoDetalhe, name: "NOTE-B", endpoint: "/v1/admin/profiles/recurso-1/equipments/maquina-2" },
];

function response(data: unknown) {
    return { data, status: 200, statusText: "OK", headers: {}, config: { headers: new AxiosHeaders() } };
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    let deletedId: string | undefined;
    vi.mocked(http.delete).mockImplementation(async (url) => {
        deletedId = url.split("/").pop();
        return response(undefined);
    });
    vi.mocked(http.get).mockImplementation(async (url) => {
        const path = url.split("?")[0];
        if (path === "/v1/admin/profiles/recurso-1") return response(profile);
        const content = (lists[path] ?? []).filter((item) => item.id !== deletedId);
        return response(path.endsWith("/equipments") ? content : {
            content, totalElements: content.length, totalPages: 1, number: 0, size: 9, last: true,
        });
    });
});
afterEach(() => vi.restoreAllMocks());

async function openConfirmation({ Page, kind }: typeof cases[number]) {
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const isMachine = kind === "máquina";
    render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={[isMachine ? "/admin/talentos/recurso-1" : "/"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes><Route path={isMachine ? "/admin/talentos/:id" : "/"} element={<Page />} /></Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
    if (isMachine) await user.click(await screen.findByRole("button", { name: "Informações do Recurso" }));
    await user.click((await screen.findAllByTitle("Excluir"))[1]);
    expect(screen.getByRole("heading", { name: `Excluir ${kind}?` })).toBeVisible();
    expect(http.delete).not.toHaveBeenCalled();
    return user;
}

describe.each(cases)("Exclusão de $kind", (testCase) => {
    it("permite cancelar sem excluir", async () => {
        const user = await openConfirmation(testCase);
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(http.delete).not.toHaveBeenCalled();
        expect(screen.queryByRole("heading", { name: `Excluir ${testCase.kind}?` })).not.toBeInTheDocument();
        expect(screen.getByText(testCase.name)).toBeVisible();
    });

    it("exclui o item confirmado pelo endpoint correto e atualiza a tela", async () => {
        const user = await openConfirmation(testCase);
        await user.click(screen.getByText("Excluir", { selector: "button" }));
        await waitFor(() => expect(screen.queryByText(testCase.name)).not.toBeInTheDocument());
        expect(http.delete).toHaveBeenCalledOnce();
        expect(http.delete).toHaveBeenCalledWith(testCase.endpoint);
        expect(screen.queryByRole("heading", { name: `Excluir ${testCase.kind}?` })).not.toBeInTheDocument();
        expect(screen.getAllByTitle("Excluir")).toHaveLength(1);
        // A exclusão não deve salvar o formulário, cancelar uma vaga nem inativar um recurso.
        expect(http.post).not.toHaveBeenCalled();
        expect(http.put).not.toHaveBeenCalled();
        expect(http.patch).not.toHaveBeenCalled();
    });

    it("exibe erro e mantém o item e a confirmação quando a API falha", async () => {
        vi.mocked(http.delete).mockRejectedValueOnce(new Error("Falha ao excluir"));
        const user = await openConfirmation(testCase);
        await user.click(screen.getByText("Excluir", { selector: "button" }));
        await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
        expect(toast.success).not.toHaveBeenCalled();
        expect(screen.getByText(testCase.name)).toBeVisible();
        expect(screen.getByRole("heading", { name: `Excluir ${testCase.kind}?` })).toBeVisible();
        await waitFor(() => expect(screen.getByText("Excluir", { selector: "button" })).toBeEnabled());
    });
});
