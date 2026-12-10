import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Textarea } from "./Textarea";

describe("Textarea Component", () => {
    it("deve inicializar o contador e truncar entrada acima do limite", () => {
        const handleChange = vi.fn();
        render(
            <Textarea
                aria-label="Descrição"
                defaultValue="ab"
                maxLength={3}
                onChange={handleChange}
            />,
        );
        const textarea = screen.getByRole("textbox");

        expect(screen.getByText("2/3")).toBeInTheDocument();
        fireEvent.change(textarea, { target: { value: "abcdef" } });

        expect(textarea).toHaveValue("abc");
        expect(screen.getByText("3/3")).toBeInTheDocument();
        expect(handleChange.mock.calls[0][0].target.value).toBe("abc");
    });
});
