import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { Textarea } from './Textarea';

describe('Textarea Component', () => {
    it('deve renderizar o textarea e placeholder corretamente', () => {
        render(<Textarea placeholder="Descreva o projeto" />);
        expect(screen.getByPlaceholderText('Descreva o projeto')).toBeInTheDocument();
    });

    it('deve renderizar a label e mensagem de erro com estilo de erro', () => {
        render(<Textarea label="Descrição" error="Descrição é obrigatória" />);
        const textarea = screen.getByLabelText('Descrição');
        expect(screen.getByText('Descrição é obrigatória')).toBeInTheDocument();
        expect(textarea).toHaveAttribute('aria-invalid', 'true');
        expect(textarea).toHaveAccessibleDescription('Descrição é obrigatória');
        expect(textarea.className).toContain('border-red-400');
    });

    it('deve indicar campos obrigatórios e associar o rótulo', () => {
        render(<Textarea label="Descrição" required />);
        expect(screen.getByLabelText('Descrição *')).toHaveAttribute('aria-required', 'true');
    });

    it('deve exibir contador dinâmico atual/limite por padrão quando maxLength for definido', () => {
        render(<Textarea label="Descrição" maxLength={500} value="Texto" onChange={vi.fn()} />);
        expect(screen.getByText('5/500')).toBeInTheDocument();
    });

    it('não deve exibir contador quando showCounter for false', () => {
        render(<Textarea maxLength={500} showCounter={false} defaultValue="Texto" />);
        expect(screen.queryByText('5/500')).not.toBeInTheDocument();
    });

    it('deve truncar entrada acima de maxLength no onChange', () => {
        const handleChange = vi.fn();
        render(<Textarea maxLength={6} onChange={handleChange} />);

        const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
        fireEvent.change(textarea, { target: { value: '1234567890' } });

        expect(textarea.value).toBe('123456');
        expect(handleChange).toHaveBeenCalledTimes(1);
        expect(screen.getByText('6/6')).toBeInTheDocument();
    });

    it('deve sincronizar contador com React Hook Form (register)', () => {
        function FormExample() {
            const { register } = useForm({ defaultValues: { descricao: 'Inicial' } });
            return <Textarea maxLength={100} {...register('descricao')} />;
        }

        render(<FormExample />);
        expect(screen.getByText('7/100')).toBeInTheDocument();

        const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
        fireEvent.change(textarea, { target: { value: 'Atualizado' } });
        expect(screen.getByText('10/100')).toBeInTheDocument();
    });
});
