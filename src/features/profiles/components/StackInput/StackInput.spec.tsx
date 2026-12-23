import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { Skill } from '@/features/skills';
import { StackInput } from './StackInput';

const hardSkills: Skill[] = [
    {
        id: 'react',
        name: 'React',
        type: 'HARD',
        active: true,
        category: 'FRONTEND',
        resourcesCount: 0,
        averageProficiency: 0,
    },
];
const softSkills: Skill[] = [
    {
        id: 'communication',
        name: 'Comunicação',
        type: 'SOFT',
        active: true,
        category: 'COMMUNICATION',
        resourcesCount: 0,
        averageProficiency: 0,
    },
];

const hardSkillsPlaceholder = 'Ex: React, Python, Docker...';
const softSkillsPlaceholder = 'Ex: Comunicação Assertiva, Trabalho em equipe e colaboração...';

describe('Componente StackInput', () => {
    it('deve renderizar o input vazio e a legenda descritiva de escala', () => {
        render(<StackInput value={[]} onChange={vi.fn()} placeholder={hardSkillsPlaceholder} />);

        expect(screen.getByPlaceholderText(hardSkillsPlaceholder)).toBeInTheDocument();
        expect(screen.getByText('Escala de nível')).toBeInTheDocument();
    });

    it('deve ocultar a seta e bloquear edição quando desabilitado', () => {
        const handleChange = vi.fn();
        render(
            <StackInput
                value={[{ name: 'React', level: 7 }]}
                onChange={handleChange}
                skills={hardSkills}
                placeholder={hardSkillsPlaceholder}
                disabled
            />,
        );

        expect(screen.getByPlaceholderText(hardSkillsPlaceholder)).toBeDisabled();
        expect(screen.queryByRole('button', { name: 'Mostrar todas as sugestões' })).not.toBeInTheDocument();
        expect(screen.getByTitle('Editar nível')).toBeDisabled();

        const removeButton = screen.getByTitle('Remover');
        expect(removeButton).toBeDisabled();
        fireEvent.click(removeButton);
        expect(handleChange).not.toHaveBeenCalled();
    });

    it('deve mostrar a lista de sugestões filtradas ao digitar um valor correspondente', () => {
        const skills: Skill[] = [
            ...hardSkills,
            {
                id: 'python',
                name: 'Python',
                type: 'HARD',
                active: true,
                category: 'BACKEND',
                resourcesCount: 0,
                averageProficiency: 0,
            },
        ];
        render(<StackInput value={[]} onChange={vi.fn()} skills={skills} placeholder={hardSkillsPlaceholder} />);

        const input = screen.getByPlaceholderText(hardSkillsPlaceholder);
        fireEvent.change(input, { target: { value: 'Rea' } });

        expect(screen.getByRole('button', { name: 'React' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Python' })).not.toBeInTheDocument();
        const suggestionsButton = screen.getByRole('button', { name: 'Mostrar todas as sugestões' });
        expect(suggestionsButton).toHaveAttribute('aria-expanded', 'true');
        expect(suggestionsButton.querySelector('svg')).toHaveClass('rotate-180');
        expect(screen.queryByText('Nível de conhecimento em')).not.toBeInTheDocument();

        fireEvent.click(suggestionsButton);
        expect(screen.queryByRole('button', { name: 'React' })).not.toBeInTheDocument();
        expect(suggestionsButton).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(suggestionsButton);
        expect(screen.getByRole('button', { name: 'React' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Python' })).not.toBeInTheDocument();
    });

    it('deve mostrar todas as sugestões ao clicar no chevron, sem aplicar o filtro de busca', () => {
        const skills: Skill[] = [
            ...hardSkills,
            ...Array.from({ length: 9 }, (_, index) => ({
                id: `skill-${index + 1}`,
                name: `Skill ${index + 1}`,
                type: 'HARD' as const,
                active: true,
                category: 'FRONTEND' as const,
                resourcesCount: 0,
                averageProficiency: 0,
            })),
        ];
        render(<StackInput value={[]} onChange={vi.fn()} skills={skills} placeholder={hardSkillsPlaceholder} />);

        fireEvent.click(screen.getByRole('button', { name: 'Mostrar todas as sugestões' }));

        expect(screen.getByRole('button', { name: 'React' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Skill 9' })).toBeInTheDocument();
    });

    it('deve exibir o nível e permitir adicionar somente após selecionar uma sugestão', () => {
        const handleChange = vi.fn();
        render(<StackInput value={[]} onChange={handleChange} skills={hardSkills} placeholder={hardSkillsPlaceholder} />);

        const input = screen.getByPlaceholderText(hardSkillsPlaceholder);
        fireEvent.change(input, { target: { value: 'Skill inexistente' } });

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: '+ Adicionar' })).not.toBeInTheDocument();

        fireEvent.change(input, { target: { value: 'React' } });
        fireEvent.mouseDown(screen.getByRole('button', { name: 'React' }));

        expect(screen.getByText(/Nível de conhecimento em/)).toBeInTheDocument();
        const slider = screen.getByRole('slider');
        fireEvent.change(slider, { target: { value: '8' } });
        const addButton = screen.getByRole('button', { name: '+ Adicionar' });
        fireEvent.click(addButton);

        expect(handleChange).toHaveBeenCalledTimes(1);
        expect(handleChange).toHaveBeenCalledWith([{ name: 'React', level: 8 }]);
    });

    it('deve permitir avaliar soft skills recebidas como sugestões', () => {
        const handleChange = vi.fn();
        render(<StackInput value={[]} onChange={handleChange} skills={softSkills} placeholder={softSkillsPlaceholder} />);

        const input = screen.getByPlaceholderText(softSkillsPlaceholder);
        fireEvent.change(input, { target: { value: 'Com' } });
        fireEvent.mouseDown(screen.getByRole('button', { name: 'Comunicação' }));
        fireEvent.click(screen.getByRole('button', { name: '+ Adicionar' }));

        expect(handleChange).toHaveBeenCalledWith([{ name: 'Comunicação', level: 5 }]);
    });

    it('deve renderizar as skills já existentes e permitir a remoção ao clicar no X', () => {
        const handleChange = vi.fn();
        const existingStacks = [{ name: 'Vue.js', level: 6 }];

        render(<StackInput value={existingStacks} onChange={handleChange} placeholder={hardSkillsPlaceholder} />);

        expect(screen.getByText('Vue.js')).toBeInTheDocument();
        expect(screen.getByText('6')).toBeInTheDocument();

        // Clica no botão de remoção (X)
        const removeButton = screen.getByTitle('Remover');
        fireEvent.click(removeButton);

        expect(handleChange).toHaveBeenCalledWith([]);
    });
});
