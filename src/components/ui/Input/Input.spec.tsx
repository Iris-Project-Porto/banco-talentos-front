import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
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

    it('deve exibir contador dinâmico atual/limite quando showCounter e maxLength forem informados', () => {
        render(<Input label="Nome" maxLength={10} showCounter defaultValue="Abc" />);
        expect(screen.getByText('3/10')).toBeInTheDocument();

        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'Abcdef' } });
        expect(screen.getByText('6/10')).toBeInTheDocument();
    });

    it('deve truncar entrada acima de maxLength no onChange', () => {
        const handleChange = vi.fn();
        render(<Input maxLength={5} showCounter onChange={handleChange} />);

        const input = screen.getByRole('textbox') as HTMLInputElement;
        fireEvent.change(input, { target: { value: '123456789' } });

        expect(input.value).toBe('12345');
        expect(handleChange).toHaveBeenCalledTimes(1);
        expect(screen.getByText('5/5')).toBeInTheDocument();
    });

    it('deve sincronizar contador com React Hook Form (register)', () => {
        function FormExample() {
            const { register } = useForm({ defaultValues: { nome: 'Projeto' } });
            return <Input maxLength={20} showCounter {...register('nome')} />;
        }

        render(<FormExample />);
        expect(screen.getByText('7/20')).toBeInTheDocument();

        const input = screen.getByRole('textbox') as HTMLInputElement;
        fireEvent.change(input, { target: { value: 'Novo' } });
        expect(screen.getByText('4/20')).toBeInTheDocument();
    });
});
