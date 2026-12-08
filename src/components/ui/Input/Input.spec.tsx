import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Input } from './Input';

describe('Input Component', () => {
    it('deve renderizar o input corretamente', () => {
        render(<Input placeholder="Insira o seu nome" />);
        expect(screen.getByPlaceholderText('Insira o seu nome')).toBeInTheDocument();
    });

    it('deve renderizar a label se fornecida', () => {
        render(<Input label="Email" id="email" />);
        expect(screen.getByText('Email')).toBeInTheDocument();
        expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email');
    });

    it('deve renderizar a mensagem de erro e aplicar estilos de erro', () => {
        render(<Input error="O email é obrigatório" />);
        expect(screen.getByText('O email é obrigatório')).toBeInTheDocument();

        const input = screen.getByRole('textbox');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(input).toHaveAccessibleDescription('O email é obrigatório');
        expect(input.className).toContain('border-red-400'); // Verifica a classe de erro Tailwind
    });

    it('deve renderizar o labelRight (ex: link de esqueci a password)', () => {
        render(<Input labelRight={<span>Esqueceu a password?</span>} />);
        expect(screen.getByText('Esqueceu a password?')).toBeInTheDocument();
    });

    it('deve limitar o ano a 4 dígitos em campos type="date"', () => {
        const { container } = render(<Input type="date" aria-label="Data" />);
        const input = container.querySelector('input[type="date"]');
        expect(input).toHaveAttribute('max', '9999-12-31');
    });

    it('deve respeitar max customizado em campos type="date"', () => {
        const { container } = render(<Input type="date" max="2030-12-31" aria-label="Data" />);
        const input = container.querySelector('input[type="date"]');
        expect(input).toHaveAttribute('max', '2030-12-31');
    });
});
