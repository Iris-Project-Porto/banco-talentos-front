import { useMemo, useRef, useState } from "react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { useQuery } from "@tanstack/react-query";
import { Avatar, FloatingActionButton, getProgressColor, Input, Tag } from "@/components/ui";
import { ArrowLeft, Check } from "lucide-react";
import { profilesApi } from "@/features/profiles";
import { isResourceAllocated, type Match } from "../../types/types";
import { ExternalLink } from "lucide-react";
import { VAGA_FIELD_LIMITS } from "../../validations/validations";

export interface AllocationResourceData {
    resourceId: string;
    resourceName: string;
    startDate: string;
    role: string;
}

const EXPERIENCE_LEVEL_MAP: Record<string, string> = {
    JUNIOR: "Júnior",
    PLENO: "Pleno",
    SENIOR: "Sênior",
    ESPECIALISTA: "Especialista",
};

const MODALITY_MAP: Record<string, string> = {
    REMOTO: "Remoto",
    HIBRIDO: "Híbrido",
    PRESENCIAL: "Presencial",
};

export interface AllocationStepProps {
    vaga: {
        title?: string;
        projectName?: string;
        squadName?: string;
        experienceLevel?: string;
        modality?: string;
        estimatedAllocationWeeks?: number;
        recruiter?: string;
        isUrgent?: boolean;
        status?: string;
        skills?: Array<{ name: string; type: "MANDATORY" | "DESIRABLE" }>;
    };
    selectedMatches: Match[];
    onConfirm: (allocation: AllocationResourceData) => void;
    onBack?: () => void;
    onReturnToVagas?: () => void;
    saving?: boolean;
}

function extractSkillNames(
    skills?: Array<{ name?: string; skill?: { name?: string } } | string> | null
): string[] {
    if (!skills || !Array.isArray(skills)) return [];
    return skills
        .map((s) => {
            if (typeof s === "string") return s;
            return s.skill?.name || s.name || "";
        })
        .map((s) => s.trim())
        .filter(Boolean);
}

function CandidateSkills({ match, vagaSkillSet }: { match: Match; vagaSkillSet: Set<string> }) {
    const { data: profile, isLoading } = useQuery({
        queryKey: ["profiles", match.id],
        queryFn: () => profilesApi.getProfileById(match.id),
        staleTime: 5 * 60 * 1000,
        enabled: Boolean(match.id),
    });

    const profileSkillNames = extractSkillNames(profile?.skills || (match as any).skills);
    const mainSkillNames = (match.mainSkills || []).map((ms) => ms.name).filter(Boolean);

    const allSkills = profileSkillNames.length > 0 ? profileSkillNames : mainSkillNames;
    const uniqueSkills = Array.from(new Set(allSkills));

    const isRelatedToVaga = (skillName: string) => {
        const normalized = skillName.trim().toLowerCase();
        if (vagaSkillSet.size > 0) {
            return vagaSkillSet.has(normalized);
        }
        return mainSkillNames.some((ms) => ms.trim().toLowerCase() === normalized);
    };

    const orderedSkills = [
        ...uniqueSkills.filter(isRelatedToVaga),
        ...uniqueSkills.filter((skill) => !isRelatedToVaga(skill)),
    ];

    return (
        <div className="mt-3">
            <p className="text-xs text-slate-400 font-medium mb-1.5">Skills do Candidato</p>
            {isLoading && orderedSkills.length === 0 ? (
                <span className="text-xs text-slate-400">Carregando skills...</span>
            ) : orderedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                    {orderedSkills.map((skill) =>
                        isRelatedToVaga(skill) ? (
                            <span
                                key={skill}
                                className="inline-flex items-center text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-sm px-2 py-0.5 font-medium"
                            >
                                {skill}
                            </span>
                        ) : (
                            <Tag key={skill} kind="skill">
                                {skill}
                            </Tag>
                        )
                    )}
                </div>
            ) : (
                <span className="text-xs text-slate-400">Nenhuma skill informada</span>
            )}
        </div>
    );
}

export function AllocationStep({
    vaga,
    selectedMatches,
    onConfirm,
    onBack,
    onReturnToVagas,
    saving = false,
}: AllocationStepProps) {
    const formRef = useRef<HTMLDivElement>(null);
    const [selectionError, setSelectionError] = useState(false);
    const today = new Date().toISOString().slice(0, 10);

    const vagaSkillSet = useMemo(() => {
        const names = (vaga.skills || [])
            .map((s) => s.name?.trim().toLowerCase())
            .filter((name): name is string => Boolean(name));
        return new Set(names);
    }, [vaga.skills]);

    const sortedMatches = useMemo(() => {
        return [...selectedMatches].sort((a, b) => {
            const scoreDiff = (b.matchScore ?? 0) - (a.matchScore ?? 0);
            if (scoreDiff !== 0) return scoreDiff;
            return (a.rankingScore ?? 0) - (b.rankingScore ?? 0);
        });
    }, [selectedMatches]);

    const availableMatches = useMemo(
        () => sortedMatches.filter((m) => !isResourceAllocated(m.availability)),
        [sortedMatches]
    );

    const [selectedResourceId, setSelectedResourceId] = useState<string | null>(() =>
        availableMatches.length === 1 ? availableMatches[0].id : null
    );

    const effectiveSelectedId = useMemo(() => {
        if (selectedResourceId && availableMatches.some((m) => m.id === selectedResourceId)) {
            return selectedResourceId;
        }
        return availableMatches.length === 1 ? availableMatches[0].id : null;
    }, [selectedResourceId, availableMatches]);

    const selectedMatch = useMemo(
        () => sortedMatches.find((m) => m.id === effectiveSelectedId) || null,
        [sortedMatches, effectiveSelectedId]
    );

    function getDefaultAllocation(match: Match) {
        return {
            startDate: today,
            role: match.description || vaga.title || "Desenvolvedor",
        };
    }

    const [allocations, setAllocations] = useState<Record<string, { startDate: string; role: string }>>(() => {
        const initialMap: Record<string, { startDate: string; role: string }> = {};
        selectedMatches.forEach((m) => {
            initialMap[m.id] = getDefaultAllocation(m);
        });
        return initialMap;
    });

    const [fieldErrors, setFieldErrors] = useState<{ startDate?: string; role?: string }>({});

    function selectCandidate(matchId: string) {
        const candidate = sortedMatches.find((m) => m.id === matchId);
        if (candidate && isResourceAllocated(candidate.availability)) return;
        setSelectedResourceId(matchId);
        setSelectionError(false);
        setFieldErrors({});
    }

    function updateField(match: Match, field: "startDate" | "role", value: string) {
        setAllocations((prev) => ({
            ...prev,
            [match.id]: {
                ...(prev[match.id] || getDefaultAllocation(match)),
                [field]: value,
            },
        }));
        if (effectiveSelectedId === match.id) {
            setFieldErrors((prev) => ({
                ...prev,
                [field]: field === "role"
                    ? value.trim() && value.length <= VAGA_FIELD_LIMITS.allocationRole
                        ? undefined
                        : prev[field]
                    : value.trim()
                        ? undefined
                        : prev[field],
            }));
        }
    }

    function handleConfirm() {
        if (!selectedMatch) {
            setSelectionError(true);
            showFormValidationErrors(formRef.current);
            return;
        }
        if (isResourceAllocated(selectedMatch.availability)) return;
        const current = allocations[selectedMatch.id] || getDefaultAllocation(selectedMatch);
        const errors: { startDate?: string; role?: string } = {};
        if (!current.startDate) {
            errors.startDate = "Informe a data de início";
        }
        if (!current.role.trim()) {
            errors.role = "Informe o cargo/função";
        } else if (current.role.length > VAGA_FIELD_LIMITS.allocationRole) {
            errors.role = `Cargo/função deve ter no máximo ${VAGA_FIELD_LIMITS.allocationRole} caracteres`;
        }
        if (errors.startDate || errors.role) {
            setFieldErrors(errors);
            showFormValidationErrors(formRef.current);
            return;
        }
        setFieldErrors({});
        onConfirm({
            resourceId: selectedMatch.id,
            resourceName: selectedMatch.name,
            startDate: current.startDate,
            role: current.role.trim(),
        });
    }

    const mandatorySkills = (vaga.skills || [])
        .filter((s) => s.type === "MANDATORY")
        .map((s) => s.name)
        .join(", ");

    const formattedLevel = vaga.experienceLevel
        ? EXPERIENCE_LEVEL_MAP[vaga.experienceLevel] || vaga.experienceLevel
        : "—";

    const formattedModality = vaga.modality
        ? MODALITY_MAP[vaga.modality] || vaga.modality
        : "—";

    const count = availableMatches.length;

    return (
        <div ref={formRef} className="flex flex-col gap-6">
            {/* Card Resumo da Vaga */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
                <h3 className="text-base font-bold text-slate-800">Resumo da Vaga</h3>
                <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">{vaga.title || "Vaga sem título"}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700">
                            <span className="inline-flex items-center justify-center size-3.5 rounded-full bg-blue-600 text-white text-[9px] font-black leading-none">
                                !
                            </span>
                            Em Alocação
                        </span>
                        {vaga.isUrgent && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-700">
                                <span className="inline-flex items-center justify-center size-3.5 rounded-full bg-red-600 text-white text-[9px] font-black leading-none">
                                    !
                                </span>
                                Urgente
                            </span>
                        )}
                    </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Projeto</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">{vaga.projectName || "—"}</p>
                    </div>
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Squad</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">{vaga.squadName || "—"}</p>
                    </div>
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Nível</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">{formattedLevel}</p>
                    </div>
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Modelo</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">{formattedModality}</p>
                    </div>
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Duração Estimada</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">
                            {vaga.estimatedAllocationWeeks ? `${vaga.estimatedAllocationWeeks} semanas` : "—"}
                        </p>
                    </div>
                    <div className="lg:border-r lg:border-slate-200 lg:pr-3">
                        <p className="text-xs text-slate-400 font-medium">Recrutador</p>
                        <p className="text-sm font-semibold text-slate-800 truncate">{vaga.recruiter || "—"}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 font-medium">Skills Obrigatórias</p>
                        <p className="text-sm font-semibold text-slate-800 truncate" title={mandatorySkills}>
                            {mandatorySkills || "—"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Grid de Cards dos Recursos Finalistas */}
            {count === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
                    Nenhum recurso selecionado para alocação. Volte ao Match para selecionar candidatos.
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <p className="text-sm font-semibold text-slate-700">
                            {count === 1
                                ? "Candidato selecionado para preencher a vaga"
                                : `Finalistas (${count}) — selecione 1 candidato para preencher a vaga`}
                        </p>
                        {count > 1 && !selectedMatch && (
                            <span className="text-xs font-medium text-amber-600">
                                Escolha um candidato abaixo para confirmar a alocação
                            </span>
                        )}
                    </div>


                    <div
                        role="radiogroup"
                        aria-label="Candidato para alocação *"
                        aria-required="true"
                        aria-invalid={selectionError}
                        aria-describedby={selectionError ? "allocation-candidate-error" : undefined}
                        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
                    >
                        {availableMatches.map((match, index) => {
                            const item = allocations[match.id] || getDefaultAllocation(match);
                            const isSelected = effectiveSelectedId === match.id;
                            const isAllocated = isResourceAllocated(match.availability);
                            return (
                                <div
                                    key={match.id}
                                    onClick={() => !isAllocated && selectCandidate(match.id)}
                                    title={isAllocated ? "Recurso já alocado em outro projeto (seleção desabilitada)" : undefined}
                                    className={`rounded-xl border bg-white p-5 shadow-card flex flex-col justify-between transition-all ${isAllocated
                                        ? "border-slate-200 opacity-60 cursor-not-allowed bg-slate-50/50"
                                        : isSelected
                                            ? "border-pink ring-2 ring-pink/15 cursor-pointer"
                                            : "border-slate-200 hover:border-slate-300 cursor-pointer"
                                        }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-slate-400">{index + 1}</span>
                                            <label
                                                className={`inline-flex items-center gap-2 ${isAllocated ? "cursor-not-allowed" : "cursor-pointer"
                                                    }`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (isAllocated) e.preventDefault();
                                                }}
                                            >
                                                <input
                                                    type="radio"
                                                    name="allocation-candidate"
                                                    value={match.id}
                                                    checked={isSelected}
                                                    disabled={isAllocated}
                                                    onChange={() => !isAllocated && selectCandidate(match.id)}
                                                    aria-label={
                                                        isAllocated
                                                            ? `${match.name} está em projeto - seleção desabilitada`
                                                            : `Selecionar ${match.name}`
                                                    }
                                                    className={`size-4 accent-pink ${isAllocated ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                                                        }`}
                                                />
                                                <span
                                                    className={`text-xs font-semibold ${isAllocated
                                                        ? "text-slate-400"
                                                        : isSelected
                                                            ? "text-pink"
                                                            : "text-slate-500"
                                                        }`}
                                                >
                                                    {isAllocated ? "Indisponível (Em projeto)" : isSelected ? "Selecionado" : "Selecionar"}
                                                </span>
                                            </label>
                                        </div>

                                        <div className="mt-2 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <Avatar name={match.name} photoUrl={match.photoUrl} size={42} />
                                                <div className="min-w-0">
                                                    <h4 className="text-base font-bold text-slate-900 truncate">{match.name}</h4>
                                                    <p className="text-xs text-slate-500 truncate">
                                                        {match.description || match.squadName || "Colaborador"}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                <span className={`text-sm font-bold ${getProgressColor(match.matchScore)}`}>
                                                    {match.matchScore}% Match
                                                </span>
                                                {isAllocated && (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                                        Em projeto
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <CandidateSkills match={match} vagaSkillSet={vagaSkillSet} />
                                    </div>

                                    <div
                                        className="mt-4 border-t border-slate-100 pt-4 cursor-default"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3  sm:place-items-stretch">
                                            <Input
                                                aria-label="Data Início"
                                                label="Data Início *"
                                                type="date"
                                                disabled={isAllocated}
                                                value={item.startDate}
                                                error={isSelected ? fieldErrors.startDate : undefined}
                                                onChange={(e) => updateField(match, "startDate", e.target.value)}
                                            />
                                            <Input
                                                aria-label="Cargo/função"
                                                label="Cargo/função *"
                                                type="text"
                                                placeholder="Ex: Tech Lead Frontend"
                                                disabled={isAllocated}
                                                value={item.role}
                                                maxLength={VAGA_FIELD_LIMITS.allocationRole}
                                                showCounter={false}
                                                error={isSelected ? fieldErrors.role : undefined}
                                                onChange={(e) => updateField(match, "role", e.target.value)}
                                            />
                                            <div className="col-span-2 text-center" onClick={() => window.open(`/admin/talentos/${match.id}`, "_blank")}>
                                                <span className={"text-blue-500 text-xs font-semibold hover:underline cursor-pointer"}>Ver Perfil Completo</span> 
                                                <ExternalLink className="h-4 w-4 ml-1 inline text-blue-500" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {selectionError && !selectedMatch && <p id="allocation-candidate-error" className="text-xs text-red-500">Selecione um candidato para alocação.</p>}
            <div className="fixed bottom-6 right-6 z-40 flex max-w-[calc(100vw-3rem)] flex-wrap items-center justify-end gap-3">
                {onBack && (
                    <FloatingActionButton
                        floating={false}
                        variant="secondary"
                        label="Voltar"
                        icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                        disabled={saving}
                        onClick={onBack}
                    />
                )}
                <FloatingActionButton
                    floating={false}
                    variant="secondary"
                    label="Salvar e Fechar"
                    onClick={onReturnToVagas}
                />
                
                <FloatingActionButton
                    icon={<Check className="h-4 w-4" aria-hidden="true" />}
                    floating={false}
                    label={
                        selectedMatch
                            ? `Confirmar Alocação de ${selectedMatch.name.split(" ")[0]}`
                            : "Confirmar Alocação do Recurso"
                    }
                    disabled={availableMatches.length === 0}
                    iconPosition="right"
                    loading={saving}
                    onClick={handleConfirm}
                />
            </div>
        </div>
    );
}
