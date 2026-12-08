import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { EDITABLE_JOB_STATUSES, vagasApi, VagaWizard as VagaWizardComponent, type JobPostingPayload } from "@/features/vagas";
import { getApiError } from "@/lib/axios";

type SavePayload = JobPostingPayload & { id?: string };

export default function VagaForm() {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: vaga, isLoading: loadingVaga, isError: vagaError } = useQuery({
        queryKey: ["vagas", "detail", id],
        queryFn: () => vagasApi.getById(id!),
        enabled: isEdit,
    });

    const saveMutation = useMutation({
        mutationFn: async ({ id: vagaId, ...body }: SavePayload) => {
            if (vaga && !EDITABLE_JOB_STATUSES.includes(vaga.status)) {
                throw new Error("Esta vaga está somente para leitura.");
            }
            return vagaId ? vagasApi.update(vagaId, body) : vagasApi.create(body);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["vagas"] });
        },
        onError: (error) => {
            toast.error(
                getApiError(
                    error,
                    "Ocorreu um erro ao salvar a vaga. Verifique os dados e tente novamente.",
                ),
            );
        },
    });

    function goBack() {
        navigate("/admin/vagas");
    }

    async function handleAllocationSuccess() {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["vagas"] }),
            queryClient.invalidateQueries({ queryKey: ["squads"] }),
            queryClient.invalidateQueries({ queryKey: ["projects"] }),
            queryClient.invalidateQueries({ queryKey: ["profiles-catalog"] }),
            queryClient.invalidateQueries({ queryKey: ["profiles-ativos"] }),
            queryClient.invalidateQueries({ queryKey: ["profiles-todos"] }),
            queryClient.invalidateQueries({ queryKey: ["profiles"] }),
            queryClient.invalidateQueries({ queryKey: ["talento"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboard-data"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboard-vagas-ativas"] }),
            queryClient.invalidateQueries({ queryKey: ["audit"] }),
            queryClient.invalidateQueries({ queryKey: ["historico"] }),
        ]);
        goBack();
    }

    if (loadingVaga) {
        return <p className="text-sm text-slate-400">Carregando...</p>;
    }

    if (isEdit && (vagaError || !vaga)) {
        return <p className="text-sm text-red-500">Não foi possível carregar a vaga.</p>;
    }

    return (
        <VagaWizardComponent
            initial={vaga ?? {}}
            saving={saveMutation.isPending}
            onSave={(payload) => saveMutation.mutateAsync(payload)}
            onCancel={goBack}
            onAllocationSuccess={handleAllocationSuccess}
        />
    );
}
