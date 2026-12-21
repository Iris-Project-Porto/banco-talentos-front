import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useForm, FormProvider } from 'react-hook-form';
import { AdditionalInfoFields } from './AdditionalInfoFields';
import { type VagaFormData } from '../../validations/validations';

const FormWrapper = ({ children }: { children: React.ReactNode }) => {
    const methods = useForm<VagaFormData>();
    return <FormProvider {...methods}>{children}</FormProvider>;
};

describe('AdditionalInfoFields Component', () => {
    it('deve renderizar os campos de texto adicionais', () => {
        render(
            <FormWrapper>
                <AdditionalInfoFields canEdit={true} />
            </FormWrapper>
        );

        expect(screen.getByPlaceholderText('Conteúdo principal...')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Notas de alinhamento...')).toBeInTheDocument();
    });

    it('deve truncar descrição e anotações nos limites e atualizar os contadores', () => {
        render(
            <FormWrapper>
                <AdditionalInfoFields canEdit={true} />
            </FormWrapper>
        );

        const description = screen.getByPlaceholderText('Conteúdo principal...');
        const notes = screen.getByPlaceholderText('Notas de alinhamento...');

        expect(description).toHaveAttribute('maxLength', '5000');
        expect(notes).toHaveAttribute('maxLength', '2000');
        expect(screen.getByText('0/5000')).toBeInTheDocument();
        expect(screen.getByText('0/2000')).toBeInTheDocument();

        fireEvent.change(description, { target: { value: 'D'.repeat(5100) } });
        fireEvent.change(notes, { target: { value: 'N'.repeat(2100) } });

        expect(description).toHaveValue('D'.repeat(5000));
        expect(notes).toHaveValue('N'.repeat(2000));
        expect(screen.getByText('5000/5000')).toBeInTheDocument();
        expect(screen.getByText('2000/2000')).toBeInTheDocument();
    });

    it('deve desativar os campos quando canEdit for false', () => {
        render(
            <FormWrapper>
                <AdditionalInfoFields canEdit={false} />
            </FormWrapper>
        );

        expect(screen.getByRole('group')).toBeDisabled();
    });
});