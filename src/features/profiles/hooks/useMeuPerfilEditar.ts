import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { getApiError } from "@/lib/axios";
import { useAuth } from "@/features/auth";
import type { StackItem } from "../components/StackInput/StackInput";
import { profilesApi } from "../api/profiles.api";
import type { ProfileSkill, UserProfile } from "../types/profile";
import { formatCep, formatEmail, formatTelephone } from "@/utils/masks";
import { needsFirstProfileSubmit } from "../utils/profileUtils";
import { validateMyProfile, type MyProfileErrors } from "../validations/profileForms";

export interface MeuPerfilEditForm {
    levelOverride: string;
    photoUrl: string;
    area: string;
    about: string;
    experienceYears: string;
    contact: string;
    contactEmail: string;
    phone: string;
    address: string;
    postalCode: string;
    cityState: string;
    linkedinUrl: string;
    githubUrl: string;
}

const EMPTY_FORM: MeuPerfilEditForm = {
    levelOverride: "",
    photoUrl: "",
    area: "",
    about: "",
    experienceYears: "",
    contact: "",
    contactEmail: "",
    phone: "",
    address: "",
    postalCode: "",
    cityState: "",
    linkedinUrl: "",
    githubUrl: "",
};

function mapProfileToForm(p: UserProfile): MeuPerfilEditForm {
    return {
        levelOverride: p.levelOverride ?? "",
        photoUrl: p.photoUrl ?? "",
        area: p.area ?? "",
        about: p.about ?? "",
        experienceYears: p.experienceYears != null ? String(p.experienceYears) : "",
        contact: p.contact ?? "",
        contactEmail: formatEmail(p.contactEmail ?? ""),
        phone: formatTelephone(p.phone ?? ""),
        address: p.address ?? "",
        postalCode: formatCep(p.postalCode ?? ""),
        cityState: p.cityState ?? "",
        linkedinUrl: p.linkedinUrl ?? "",
        githubUrl: p.githubUrl ?? "",
    };
}

export function useMeuPerfilEditar() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, markProfileCreated } = useAuth();
    const [form, setForm] = useState<MeuPerfilEditForm>(EMPTY_FORM);
    const [hardSkills, setHardSkills] = useState<StackItem[]>([]);
    const [submitted, setSubmitted] = useState(false);
    const errors = submitted ? validateMyProfile(form, hardSkills.length) : {};

    const {
        data: profile,
        isLoading,
        isError,
        error,
    } = useQuery<UserProfile>({
        queryKey: ["meu-perfil"],
        queryFn: profilesApi.getMyProfile,
        retry: false,
        enabled: user?.hasProfile === true,
    });

    const profileMissing =
        user?.hasProfile === false ||
        (isError && (error as { response?: { status?: number } })?.response?.status === 404);

    const isFirstSubmit = profileMissing || needsFirstProfileSubmit(profile ?? null);

    useEffect(() => {
        if (!profile) return;
        setForm(mapProfileToForm(profile));
        const skills = (profile.skills ?? []).map((ps: ProfileSkill) => ({
            name: ps.skill?.name ?? ps.name ?? "",
            level: Number(ps.proficiencyLevel ?? ps.level ?? 5),
            type: ps.skill?.type ?? ps.type,
        })).filter((skill) => skill.name);

        setHardSkills(
            skills
                .filter((skill) => skill.type !== "SOFT")
                .map(({ name, level }) => ({ name, level })),
        );
    }, [profile]);

    function updateField<K extends keyof MeuPerfilEditForm>(key: K, value: MeuPerfilEditForm[K]) {
        setForm((prev) => ({ ...prev, [key]: value }));
    }

    const saveMutation = useMutation({
        mutationFn: async (payload: Record<string, unknown>) => {
            return profileMissing
                ? profilesApi.submitProfile(payload)
                : profilesApi.updateMyProfile(payload);
        },
        onSuccess: (updated) => {
            markProfileCreated();
            queryClient.setQueryData(["meu-perfil"], updated);

            if (updated.resourceStatus === "AVAILABLE") {
                queryClient.setQueriesData(
                    { queryKey: ["profiles-catalog"] },
                    (cached: unknown) => {
                        if (!cached || typeof cached !== "object") return cached;

                        const page = cached as { content?: UserProfile[] };
                        if (!Array.isArray(page.content)) return cached;

                        return {
                            ...page,
                            content: page.content.map((profile) =>
                                profile.id === updated.id
                                    ? { ...profile, resourceStatus: "AVAILABLE" as const }
                                    : profile,
                            ),
                        };
                    },
                );
            }

            queryClient.invalidateQueries({ queryKey: ["profiles-catalog"] });
            toast.success(
                isFirstSubmit
                    ? "Perfil salvo com sucesso."
                    : "Perfil atualizado com sucesso.",
            );
            navigate("/meu-perfil");
        },
        onError: (err) => {
            toast.error(getApiError(err, "Erro ao salvar perfil."));
        },
    });

    function handleSave() {
        const validationErrors = validateMyProfile(form, hardSkills.length);
        setSubmitted(true);
        const firstError = Object.keys(validationErrors)[0] as keyof MyProfileErrors | undefined;
        if (firstError) return firstError;

        saveMutation.mutate({
            ...form,
            experienceYears: form.experienceYears ? Number(form.experienceYears) : null,
            skills: hardSkills.map((s) => ({ name: s.name, type: "HARD", proficiencyLevel: s.level })),
        });
    }

    return {
        errors,
        profile: profile ?? null,
        form,
        hardSkills,
        setHardSkills,
        updateField,
        handleSave,
        loading: user?.hasProfile === true && isLoading,
        isError: isError && !profileMissing,
        isFirstSubmit,
        saving: saveMutation.isPending,
    };
}
