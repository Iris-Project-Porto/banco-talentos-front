import toast from "react-hot-toast";
import { FORM_VALIDATION_MESSAGE } from "@/utils/formValidation";
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillFormModal } from './SkillFormModal';

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

describe('Componente SkillFormModal', () => {
    it('deve renderizar o cabeçalho de Nova skill quando não houver ID inicial', () => {
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={vi.fn()} />);
        expect(screen.getByText('Cadastrar Skill')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
    });

    it('deve renderizar os campos do formulário com labels', () => {
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={vi.fn()} />);

        expect(screen.getByText('NOME DA SKILL *')).toBeInTheDocument();
        expect(screen.getByText('TIPO *')).toBeInTheDocument();
        expect(screen.getByText('CATEGORIA *')).toBeInTheDocument();
        expect(screen.getByText('DESCRIÇÃO DA COMPETÊNCIA')).toBeInTheDocument();
    });

    it('deve truncar nome e descrição nos limites e exibir os contadores', () => {
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={vi.fn()} />);
        const name = screen.getByLabelText('NOME DA SKILL *');
        const description = screen.getByLabelText('DESCRIÇÃO DA COMPETÊNCIA');

        fireEvent.change(name, { target: { value: 'n'.repeat(300) } });
        fireEvent.change(description, { target: { value: 'd'.repeat(550) } });

        expect(name).toHaveAttribute('maxLength', '255');
        expect(name).toHaveValue('n'.repeat(255));
        expect(screen.getByText('255/255')).toBeInTheDocument();
        expect(description).toHaveAttribute('maxLength', '500');
        expect(description).toHaveValue('d'.repeat(500));
        expect(screen.getByText('500/500')).toBeInTheDocument();
    });

    it('deve renderizar o cabeçalho de Editar skill quando um ID inicial for fornecido', () => {
        render(
            <SkillFormModal
                initial={{
                    id: 'skill-1',
                    name: 'React',
                    type: 'HARD',
                    category: 'FRONTEND',
                    description: 'Biblioteca JS',
                }}
                saving={false}
                onSave={vi.fn()}
                onClose={vi.fn()}
            />
        );
        expect(screen.getByText('Editar Skill')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument();
    });

    it('deve invocar onClose ao clicar no botão de fechar', async () => {
        const handleClose = vi.fn();
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={handleClose} />);

        await userEvent.click(screen.getByRole('button', { name: '×' }));
        expect(handleClose).toHaveBeenCalled();
    });

    it('deve exibir erros de validação ao submeter formulário vazio', async () => {
        const onSave = vi.fn();
        render(<SkillFormModal initial={{}} saving={false} onSave={onSave} onClose={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();

        await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(screen.getByText('Nome da skill é obrigatório')).toBeInTheDocument();
        expect(toast).toHaveBeenCalledWith(FORM_VALIDATION_MESSAGE, expect.any(Object));
        expect(onSave).not.toHaveBeenCalled();
        expect(screen.getByText('Tipo é obrigatório')).toBeInTheDocument();
        expect(screen.getByText('Categoria é obrigatória')).toBeInTheDocument();
    });

    it('deve exibir erro ao tentar cadastrar skill com nome duplicado', async () => {
        render(
            <SkillFormModal
                initial={{}}
                existingSkills={[{ id: '1', name: 'React', active: true}]}
                saving={false}
                onSave={vi.fn()}
                onClose={vi.fn()}
            />
        );

        const nameInput = screen.getByPlaceholderText(/Ex: Kubernetes, Lógica de Programação/);
        const selects = screen.getAllByRole('combobox');

        await userEvent.type(nameInput, 'React');
        await userEvent.selectOptions(selects[0], 'HARD');
        await userEvent.selectOptions(selects[1], 'FRONTEND');
        await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(screen.getByText('Já existe uma skill com este nome')).toBeInTheDocument();
    });

    it('deve chamar onSave com os dados corretos quando o formulário for válido', async () => {
        const handleSave = vi.fn();
        render(<SkillFormModal initial={{}} saving={false} onSave={handleSave} onClose={vi.fn()} />);

        const nameInput = screen.getByPlaceholderText(/Ex: Kubernetes, Lógica de Programação/);
        const selects = screen.getAllByRole('combobox');

        await userEvent.type(nameInput, 'React');
        await userEvent.selectOptions(selects[0], 'HARD');
        await userEvent.selectOptions(selects[1], 'FRONTEND');
        await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(handleSave).toHaveBeenCalledWith({
            name: 'React',
            type: 'HARD',
            category: 'FRONTEND',
            description: undefined,
        });
    });

    it('deve invocar onClose ao clicar em Cancelar', async () => {
        const handleClose = vi.fn();
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={handleClose} />);

        await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(handleClose).toHaveBeenCalled();
    });

    it('deve desabilitar o botão de salvar durante o envio', () => {
        render(<SkillFormModal initial={{}} saving={true} onSave={vi.fn()} onClose={vi.fn()} />);

        expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    });

    it('deve preencher os campos ao editar uma skill', () => {
        render(
            <SkillFormModal
                initial={{
                    id: '1',
                    name: 'React',
                    type: 'HARD',
                    category: 'FRONTEND',
                    description: 'Biblioteca JS',
                }}
                saving={false}
                onSave={vi.fn()}
                onClose={vi.fn()}
            />
        );

        const nameInput = screen.getByPlaceholderText(
            /Ex: Kubernetes, Lógica de Programação/
        ) as HTMLInputElement;
        const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];

        expect(nameInput.value).toBe('React');
        expect(selects[0].value).toBe('HARD');
        expect(selects[1].value).toBe('FRONTEND');
    });

    it('deve limpar a categoria ao trocar o tipo e permitir selecionar uma nova', async () => {
        render(<SkillFormModal initial={{}} saving={false} onSave={vi.fn()} onClose={vi.fn()} />);

        const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];

        await userEvent.selectOptions(selects[0], 'HARD');
        await userEvent.selectOptions(selects[1], 'FRONTEND');
        await userEvent.selectOptions(selects[0], 'SOFT');

        expect(selects[1]).toHaveValue('');
        expect(screen.queryByRole('option', { name: 'Frontend' })).not.toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Comunicação' })).toBeInTheDocument();

        await userEvent.selectOptions(selects[1], 'COMMUNICATION');

        expect(selects[1]).toHaveValue('COMMUNICATION');
        expect(screen.queryByText('Categoria é obrigatória')).not.toBeInTheDocument();
    });
});
