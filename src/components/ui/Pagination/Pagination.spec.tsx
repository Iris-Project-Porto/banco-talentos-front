import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
    it("renders the page controls and reports page and page-size changes", () => {
        const onPageChange = vi.fn();
        const onPageSizeChange = vi.fn();

        render(
            <Pagination
                currentPage={0}
                totalPages={226}
                totalItems={2257}
                pageSize={10}
                onPageChange={onPageChange}
                onPageSizeChange={onPageSizeChange}
            />,
        );

        expect(screen.getByText("de 226")).toBeInTheDocument();
        expect(screen.getByText("Exibindo")).toBeInTheDocument();
        expect(screen.getByText("2257")).toBeInTheDocument();
        expect(screen.getByRole("combobox", { name: "Itens por página" })).toHaveValue("10");

        const pageInput = screen.getByRole("spinbutton", { name: "Número da página" });
        fireEvent.change(pageInput, { target: { value: "12" } });
        fireEvent.keyDown(pageInput, { key: "Enter" });
        expect(onPageChange).toHaveBeenCalledWith(11);

        fireEvent.change(screen.getByRole("combobox", { name: "Itens por página" }), {
            target: { value: "20" },
        });
        expect(onPageSizeChange).toHaveBeenCalledWith(20);
    });
});
