import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import FilaRevisao from "./FilaRevisao";

function RecursosDestino() {
    const navigate = useNavigate();
    return (
        <>
            <h1>Recursos</h1>
            <button onClick={() => navigate(-1)}>Voltar</button>
        </>
    );
}

describe("Links antigos da Fila de Revisão", () => {
    it("deve abrir Recursos e permitir voltar sem retornar à fila", async () => {
        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={["/admin/dashboard", "/admin/fila"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes>
                    <Route path="/admin/dashboard" element={<h1>Dashboard</h1>} />
                    <Route path="/admin/fila" element={<FilaRevisao />} />
                    <Route path="/admin/talentos" element={<RecursosDestino />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByRole("heading", { name: "Recursos" })).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Voltar" }));
        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    });
});
