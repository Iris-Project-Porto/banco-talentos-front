import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useForm, FormProvider } from 'react-hook-form';
import { GeneralFields } from './GeneralFields';
import { type VagaFormData } from '../../validations/validations';

const FormWrapper = ({ children, defaultValues = {} }: { children: React.ReactNode, defaultValues?: any }) => {
    const methods = useForm<VagaFormData>({ defaultValues });
    return <FormProvider {...methods}>{children}</FormProvider>;
};

describe('GeneralFields Component', () => {
    const mockDependencies = {
        filteredProjects: [{ id: 'p1', name: 'Projeto Alpha' }],
        filteredSquads: [{ id: 's1', projectId: 'p1', name: 'Squad A' }],
        loadingProjects: false,
        loadingSquads: false,
    };

    it('deve renderizar todos os campos gerais', () => {
        render(
            <FormWrapper>
                <GeneralFields canEdit={true} dependencies={mockDependencies} />
            </FormWrapper>
        );


        expect(screen.queryByText(/Código da Vaga/i)).not.toBeInTheDocument();
        expect(screen.getByText(/Título da Vaga \*/i)).toBeInTheDocument();
        expect(screen.getByText(/Projeto \*/i)).toBeInTheDocument();
        expect(screen.getByText(/Squad Responsável \*/i)).toBeInTheDocument();
        expect(screen.getByText(/Modalidade \*/i)).toBeInTheDocument();
        expect(screen.getByText(/Recrutador \*/i)).toBeInTheDocument();
        expect(screen.queryByText(/Status da Vaga/i)).not.toBeInTheDocument();

        expect(screen.getByPlaceholderText(/Nome do recrutador/i)).toBeInTheDocument();
    });

    it('deve preencher as comboboxes com os dados das dependencies', () => {
        render(
            <FormWrapper>
                <GeneralFields canEdit={true} dependencies={mockDependencies} />
            </FormWrapper>
        );

        expect(screen.getByRole('option', { name: 'Projeto Alpha' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Squad A' })).toBeInTheDocument();
    });

    it('deve limitar título e recrutador sem exibir contadores, e limitar semanas a 1–260', () => {
        render(
            <FormWrapper>
                <GeneralFields canEdit={true} dependencies={mockDependencies} />
            </FormWrapper>
        );

        const title = screen.getByLabelText('Título da Vaga *');
        const recruiter = screen.getByLabelText('Recrutador *');
        const weeks = screen.getByLabelText('Semanas de Alocação Estimadas (Opcional)');

        expect(title).toHaveAttribute('maxLength', '120');
        expect(recruiter).toHaveAttribute('maxLength', '120');
        expect(screen.queryByText('0/120')).not.toBeInTheDocument();
        expect(weeks).toHaveAttribute('min', '1');
        expect(weeks).toHaveAttribute('max', '260');

        fireEvent.change(title, { target: { value: 'T'.repeat(130) } });
        fireEvent.change(recruiter, { target: { value: 'R'.repeat(130) } });
        expect(title).toHaveValue('T'.repeat(120));
        expect(recruiter).toHaveValue('R'.repeat(120));
    });

    it('deve bloquear as fieldsets quando canEdit for false', () => {
        render(
            <FormWrapper>
                <GeneralFields canEdit={false} dependencies={mockDependencies} />
            </FormWrapper>
        );

        const fieldsets = screen.getAllByRole('group');
        expect(fieldsets.length).toBeGreaterThan(0);
        fieldsets.forEach((fieldset) => {
            expect(fieldset).toBeDisabled();
        });
    });
});
