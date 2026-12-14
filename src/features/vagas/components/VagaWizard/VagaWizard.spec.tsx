import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VagaWizard } from './VagaWizard';
import { vagasApi } from '../../api/vagas.api';

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

vi.mock('../../api/vagas.api', () => ({
    vagasApi: {
        getProjects: vi.fn(),
        getSquads: vi.fn(),
        getMatches: vi.fn(),
        allocate: vi.fn(),
        getAllocations: vi.fn(),
    }
}));

const mockProjects = [
    { id: 'proj-1', name: 'Projeto Alpha' },
    { id: 'proj-2', name: 'Projeto Beta' },
];

const mockSquads = [
    { id: 'sq-1', projectId: 'proj-1', name: 'Squad A1' },
    { id: 'sq-2', projectId: 'proj-1', name: 'Squad A2' },
    { id: 'sq-3', projectId: 'proj-2', name: 'Squad B1' },
];

const renderWithClient = (ui: React.ReactElement) => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
        },
    });
    return render(
        <QueryClientProvider client={queryClient}>
            {ui}
        </QueryClientProvider>
    );
};

describe('Componente VagaWizard', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(vagasApi.getProjects).mockResolvedValue({ content: mockProjects } as any);
        vi.mocked(vagasApi.getSquads).mockResolvedValue({ content: mockSquads } as any);
        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [],
            totalElements: 0,
            totalPages: 1,
            size: 5,
            number: 0,
        });
        vi.mocked(vagasApi.allocate).mockResolvedValue({} as any);
        vi.mocked(vagasApi.getAllocations).mockResolvedValue([]);
    });

    it('deve renderizar o cabeçalho de Nova Vaga quando não houver ID inicial', () => {
        renderWithClient(<VagaWizard initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);
        expect(screen.getByText('Cadastrar Vaga')).toBeInTheDocument();
        expect(screen.queryByText(/Status da Vaga/i)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avançar para Match' })).toBeInTheDocument();
    });

    it('deve renderizar o cabeçalho de Editar Vaga quando um ID inicial for fornecido', () => {
        renderWithClient(<VagaWizard initial={{ id: 'vaga-123', status: 'OPEN' }} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);
        expect(screen.getByText('Editar Vaga')).toBeInTheDocument();
        expect(screen.queryByText(/Status da Vaga/i)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avançar para Match' })).toBeInTheDocument();
    });

    it.each(['FILLED', 'CANCELLED', 'CLOSED'] as const)('deve manter a vaga %s somente para leitura, sem edição de status', (status) => {
        renderWithClient(
            <VagaWizard
                initial={{ id: 'vaga-123', status }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        expect(screen.getByText('Esta vaga está somente para leitura.')).toBeInTheDocument();
        expect(screen.queryByText(/Apenas o status pode ser alterado/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Status da Vaga/i)).not.toBeInTheDocument();
        expect(screen.getByPlaceholderText('Ex: VAG-001')).toBeDisabled();
        screen.getAllByRole('combobox').forEach((field) => expect(field).toBeDisabled());
        expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Avançar para Match' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Salvar status' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    });

    it('deve carregar os projetos e squads vindos da API nos seletores', async () => {
        renderWithClient(<VagaWizard initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        await waitFor(() => {
            expect(vagasApi.getProjects).toHaveBeenCalledTimes(1);
            expect(vagasApi.getSquads).toHaveBeenCalledTimes(1);
        });

        await waitFor(() => {
            expect(screen.getByText('Projeto Alpha')).toBeInTheDocument();
            expect(screen.getByText('Projeto Beta')).toBeInTheDocument();
        });
    });

    it('deve filtrar dinamicamente as squads com base no projeto selecionado', async () => {
        renderWithClient(<VagaWizard initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />);

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        const selects = screen.getAllByRole('combobox');
        const projectSelect = selects[0];

        expect(screen.getByText('Nenhuma squad neste projeto')).toBeInTheDocument();

        fireEvent.change(projectSelect, { target: { value: 'proj-1' } });

        await waitFor(() => {
            expect(screen.getByText('Squad A1')).toBeInTheDocument();
            expect(screen.getByText('Squad A2')).toBeInTheDocument();
            expect(screen.queryByText('Squad B1')).not.toBeInTheDocument();
        });
    });

    it('deve exibir erros de validação do Zod ao submeter campos obrigatórios vazios', async () => {
        const onSave = vi.fn();
        renderWithClient(<VagaWizard initial={{ title: "   ", recruiter: "   " }} saving={false} onSave={onSave} onCancel={vi.fn()} />);

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        const submitButton = screen.getByRole('button', { name: 'Avançar para Match' });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Título da vaga é obrigatório')).toBeInTheDocument();
            expect(screen.getByText('Selecione o projeto')).toBeInTheDocument();
            expect(screen.getByText('Selecione a squad')).toBeInTheDocument();
            expect(screen.getByText('A modalidade é obrigatória')).toBeInTheDocument();
            expect(screen.getByText('Informe o recrutador responsável')).toBeInTheDocument();
        });
    });

    it('deve exibir erro ao tentar salvar com soma dos pesos das skills diferente de 100%', async () => {
        renderWithClient(
            <VagaWizard
                initial={{
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 50 },
                    ],
                }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        const submitButton = screen.getByRole('button', { name: 'Avançar para Match' });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('A soma dos pesos das skills deve ser exatamente 100%')).toBeInTheDocument();
        });
    });

    it('deve invocar onSave com o payload correto e tratado após preenchimento válido', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-nova' });
        const { container } = renderWithClient(
            <VagaWizard
                initial={{
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        const selects = screen.getAllByRole('combobox');
        fireEvent.change(selects[0], { target: { value: 'proj-1' } });

        await waitFor(() => {
            expect(screen.getByText('Squad A1')).toBeInTheDocument();
        });

        fireEvent.change(selects[1], { target: { value: 'sq-1' } });
        fireEvent.change(selects[2], { target: { value: 'SENIOR' } });
        fireEvent.change(selects[3], { target: { value: 'REMOTO' } });

        fireEvent.change(screen.getByPlaceholderText('Ex: Desenvolvedor React Sênior'), { target: { value: 'Frontend Developer' } });
        fireEvent.change(screen.getByPlaceholderText('Nome do recrutador'), { target: { value: 'Paula RH' } });
        fireEvent.change(container.querySelector('input[name="estimatedAllocationWeeks"]')!, { target: { value: '12' } });
        fireEvent.change(screen.getByPlaceholderText('Conteúdo principal...'), { target: { value: 'Desenvolvedor Frontend' } });
        fireEvent.change(screen.getByPlaceholderText('Notas de alinhamento...'), { target: { value: 'Urgente' } });

        const checkbox = screen.getByLabelText('Vaga Urgente');
        fireEvent.click(checkbox);

        const dateInput = container.querySelector('input[type="date"]');
        if (dateInput) {
            fireEvent.change(dateInput, { target: { value: '2026-07-01' } });
        }

        const submitButton = screen.getByRole('button', { name: 'Avançar para Match' });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(handleSave).toHaveBeenCalledTimes(1);
            expect(handleSave).toHaveBeenCalledWith(expect.objectContaining({
                title: 'Frontend Developer',
                projectId: 'proj-1',
                squadId: 'sq-1',
                experienceLevel: 'SENIOR',
                modality: 'REMOTO',
                recruiter: 'Paula RH',
                estimatedAllocationWeeks: 12,
                status: 'SCREENING',
                description: 'Desenvolvedor Frontend',
                requirements: '',
                notes: 'Urgente',
                isUrgent: true,
                openingDate: expect.stringContaining('2026-07-01')
            }));
        });
    });

    it('deve acionar onCancel ao clicar na flecha de voltar e no botão cancelar', () => {
        const handleCancel = vi.fn();
        renderWithClient(
            <VagaWizard initial={{}} saving={false} onSave={vi.fn()} onCancel={handleCancel} />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Voltar para vagas' }));
        expect(handleCancel).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
        expect(handleCancel).toHaveBeenCalledTimes(2);
    });

    it('deve desativar os botões quando saving for true', () => {
        renderWithClient(<VagaWizard initial={{}} saving={true} onSave={vi.fn()} onCancel={vi.fn()} />);

        const cancelBtn = screen.getByRole('button', { name: /cancelar/i });
        const saveBtn = screen.getByRole('button', { name: 'Salvar' });
        const advanceBtn = screen.getByRole('button', { name: 'Avançar para Match' });

        expect(cancelBtn).toBeDisabled();
        expect(saveBtn).toBeDisabled();
        expect(advanceBtn).toBeDisabled();
    });

    it('deve resetar o campo de squad se o projeto mudar e a squad anterior se tornar inválida', async () => {
        renderWithClient(
            <VagaWizard initial={{}} saving={false} onSave={vi.fn()} onCancel={vi.fn()} />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        const selects = screen.getAllByRole('combobox');
        const projectSelect = selects[0] as HTMLSelectElement;
        const squadSelect = selects[1] as HTMLSelectElement;

        fireEvent.change(projectSelect, { target: { value: 'proj-1' } });

        await waitFor(() => {
            expect(screen.getByText('Squad A1')).toBeInTheDocument();
        });

        fireEvent.change(squadSelect, { target: { value: 'sq-1' } });

        await waitFor(() => {
            expect(squadSelect.value).toBe('sq-1');
        });

        fireEvent.change(projectSelect, { target: { value: 'proj-2' } });

        await waitFor(() => {
            expect(squadSelect.value).toBe('');
        });
    });

    it('deve chamar vagasApi.allocate ao confirmar a alocação na etapa 3 e invocar onAllocationSuccess', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-123' });
        const handleAllocationSuccess = vi.fn();

        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [
                {
                    id: 'rec-1',
                    name: 'Lucas Silveira',
                    description: 'Senior Frontend',
                    squadName: 'Squad A1',
                    availability: 'available',
                    matchScore: 96,
                    rankingScore: 1,
                    mainSkills: [],
                },
            ],
            totalElements: 1,
            totalPages: 1,
            size: 5,
            number: 0,
        });

        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-123',
                    title: 'Frontend Developer',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'SENIOR',
                    modality: 'REMOTO',
                    recruiter: 'Paula RH',
                    estimatedAllocationWeeks: 12,
                    status: 'OPEN',
                    openingDate: '2026-07-01',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
                onAllocationSuccess={handleAllocationSuccess}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        fireEvent.click(screen.getByRole('button', { name: 'Avançar para Match' }));

        await waitFor(() => {
            expect(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' }));
        fireEvent.click(screen.getByRole('button', { name: /Avançar para Alocação/i }));

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Confirmar Alocação de Lucas' })).toBeInTheDocument();
        });

        fireEvent.change(screen.getByLabelText(/Data Início/i), { target: { value: '2026-11-20' } });
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar Alocação de Lucas' }));

        await waitFor(() => {
            expect(vagasApi.allocate).toHaveBeenCalledTimes(1);
            expect(vagasApi.allocate).toHaveBeenCalledWith('vaga-123', {
                resourceId: 'rec-1',
                startDate: '2026-11-20',
                role: 'Senior Frontend',
            });
            expect(handleAllocationSuccess).toHaveBeenCalledTimes(1);
        });
    });

    it('deve salvar a seleção de recursos sem avançar para alocação', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-selecao' });
        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [
                {
                    id: 'rec-1',
                    name: 'Lucas Silveira',
                    description: 'Senior Frontend',
                    availability: 'available',
                    matchScore: 96,
                    rankingScore: 1,
                    mainSkills: [],
                },
            ],
            totalElements: 1,
            totalPages: 1,
            size: 5,
            number: 0,
        });

        renderWithClient(
            <VagaWizard
                initial={{ id: 'vaga-selecao', status: 'SCREENING' }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' }));
        fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

        await waitFor(() => {
            expect(handleSave).toHaveBeenCalledWith(
                expect.objectContaining({
                    id: 'vaga-selecao',
                    status: 'SCREENING',
                    selectedCandidateIds: ['rec-1'],
                })
            );
        });
        expect(vagasApi.allocate).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: /Avançar para Alocação/i })).toBeInTheDocument();
    });

    it('deve buscar e exibir o motivo do preenchimento quando a vaga estiver com status FILLED', async () => {
        vi.mocked(vagasApi.getAllocations).mockResolvedValue([
            {
                id: 'alloc-1',
                jobPostingId: 'vaga-123',
                resourceId: 'rec-1',
                resourceName: 'Diogo Carrasco',
                projectName: 'Iris Mobile',
                squadName: 'Squad A1',
                startDate: '2026-11-18',
                role: 'Frontend Lead',
                active: true,
            },
        ]);

        renderWithClient(
            <VagaWizard
                initial={{ id: 'vaga-123', status: 'FILLED' }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(vagasApi.getAllocations).toHaveBeenCalledWith('vaga-123');
            expect(screen.getByText('Vaga preenchida por alocação de recurso')).toBeInTheDocument();
            expect(screen.getByText('Diogo Carrasco')).toBeInTheDocument();
            expect(screen.getByText('Frontend Lead')).toBeInTheDocument();
            expect(screen.getByText(/Início: 18\/11\/2026/)).toBeInTheDocument();
        });
    });

    it('deve salvar e fechar/sair ao clicar em Salvar alterações', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-123' });
        const handleCancel = vi.fn();
        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-123',
                    title: 'Dev',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'OPEN',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={handleCancel}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

        await waitFor(() => {
            expect(handleSave).toHaveBeenCalledTimes(1);
            expect(handleSave).toHaveBeenCalledWith(expect.objectContaining({
                status: 'OPEN',
            }));
            expect(handleCancel).toHaveBeenCalledTimes(1);
        });
    });

    it('deve retornar à etapa de Dados da Vaga ao clicar no botão flutuante Voltar no Match', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-123' });
        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-123',
                    title: 'Dev',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'OPEN',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        // Avança para o Match
        fireEvent.click(screen.getByRole('button', { name: 'Avançar para Match' }));

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Voltar' })).toBeInTheDocument();
            expect(screen.getByText('Ranking de Recursos')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));

        await waitFor(() => {
            expect(screen.getByDisplayValue('Dev')).toBeInTheDocument();
        });
    });

    it('deve permitir voltar para Dados da Vaga ao clicar no Stepper a partir do Match, mas não avançar ao clicar em etapas futuras', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-123' });
        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-123',
                    title: 'Dev',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'OPEN',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.queryAllByText('Carregando...')).toHaveLength(0);
        });

        // Na etapa 0 (Dados da Vaga), clicar na etapa 2 (Match) ou 3 (Alocação) no Stepper não deve avançar
        expect(screen.queryByRole('button', { name: /Voltar para etapa 2/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Voltar para etapa 3/i })).not.toBeInTheDocument();

        // Avança normalmente para o Match
        fireEvent.click(screen.getByRole('button', { name: 'Avançar para Match' }));

        await waitFor(() => {
            expect(screen.getByText('Ranking de Recursos')).toBeInTheDocument();
        });

        // No Match (etapa 1), a etapa 0 no Stepper agora é um botão de voltar
        const stepperStep0 = screen.getByRole('button', { name: /Voltar para etapa 1: Dados da Vaga/i });
        expect(stepperStep0).toBeInTheDocument();

        // Clica na etapa 1 do Stepper para voltar
        fireEvent.click(stepperStep0);

        await waitFor(() => {
            expect(screen.getByDisplayValue('Dev')).toBeInTheDocument();
        });
    });

    it('deve abrir diretamente na etapa de Match (step 1) quando a vaga inicial tiver status SCREENING', async () => {
        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-screening-1',
                    title: 'Dev Triagem',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'SCREENING',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByText('Ranking de Recursos')).toBeInTheDocument();
        });

        expect(screen.getByRole('button', { name: /Voltar para etapa 1: Dados da Vaga/i })).toBeInTheDocument();
    });

    it('deve abrir diretamente na etapa de Alocação (step 2) quando a vaga inicial tiver status ALLOCATING', async () => {
        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-allocating-1',
                    title: 'Dev Alocando',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'ALLOCATING',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByText('Resumo da Vaga')).toBeInTheDocument();
        });

        expect(screen.getByRole('button', { name: /Voltar para etapa 2: Match de Recursos/i })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));

        await waitFor(() => {
            expect(screen.getByText('Ranking de Recursos')).toBeInTheDocument();
        });
    });

    it('deve salvar a vaga com status ALLOCATING ao clicar em Avançar para Alocação no Match', async () => {
        const handleSave = vi.fn().mockResolvedValue({ id: 'vaga-123' });
        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [
                {
                    id: 'rec-1',
                    name: 'Lucas Silveira',
                    description: 'Senior Frontend',
                    squadName: 'Squad A1',
                    availability: 'available',
                    matchScore: 96,
                    rankingScore: 1,
                    mainSkills: [],
                },
            ],
            totalElements: 1,
            totalPages: 1,
            size: 5,
            number: 0,
        });

        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-123',
                    title: 'Dev',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'PLENO',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'SCREENING',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                }}
                saving={false}
                onSave={handleSave}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Lucas Silveira' }));
        fireEvent.click(screen.getByRole('button', { name: /Avançar para Alocação/i }));

        await waitFor(() => {
            expect(handleSave).toHaveBeenCalledWith(expect.objectContaining({
                id: 'vaga-123',
                status: 'ALLOCATING',
                selectedCandidateIds: ['rec-1'],
            }));
            expect(screen.getByRole('button', { name: 'Confirmar Alocação de Lucas' })).toBeInTheDocument();
        });
    });

    it('deve hidratar os candidatos selecionados via selectedCandidateIds ao reabrir vaga com status ALLOCATING', async () => {
        localStorage.clear();
        vi.mocked(vagasApi.getMatches).mockResolvedValue({
            content: [
                {
                    id: 'rec-99',
                    name: 'Marina Silva',
                    description: 'Tech Lead',
                    squadName: 'Squad Alpha',
                    availability: 'available',
                    matchScore: 92,
                    rankingScore: 1,
                    mainSkills: [],
                },
            ],
            totalElements: 1,
            totalPages: 1,
            size: 100,
            number: 0,
        });

        renderWithClient(
            <VagaWizard
                initial={{
                    id: 'vaga-hydrated-1',
                    title: 'Dev Hidratado',
                    projectId: 'proj-1',
                    squadId: 'sq-1',
                    experienceLevel: 'SENIOR',
                    modality: 'REMOTO',
                    recruiter: 'Recrutador',
                    status: 'ALLOCATING',
                    openingDate: '2026-11-20',
                    skills: [
                        { name: 'React', type: 'MANDATORY', minLevel: 'BASIC', importanceWeight: 100 },
                    ],
                    selectedCandidateIds: ['rec-99'],
                }}
                saving={false}
                onSave={vi.fn()}
                onCancel={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Confirmar Alocação de Marina' })).toBeInTheDocument();
        });
    });
});
