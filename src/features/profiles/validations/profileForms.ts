import type { ProfileFormState } from "../types/profile";
import { PROFILE_FIELD_LIMITS } from "../profile";

export type ProfileFormErrors = Partial<Record<keyof ProfileFormState, string>>;
export type MyProfileErrors = Partial<Record<
    "area" | "about" | "experienceYears" | "hardSkills" | "levelOverride" | "photoUrl" | "linkedinUrl" | "githubUrl",
    string
>>;

export function validateMyProfile(
    form: {
        area: string;
        about: string;
        experienceYears: string;
        levelOverride: string;
        photoUrl: string;
        linkedinUrl: string;
        githubUrl: string;
    },
    skillCount: number,
): MyProfileErrors {
    const errors: MyProfileErrors = {};
    if (!form.area.trim()) errors.area = "Área de atuação é obrigatória.";
    if (!form.levelOverride.trim()) errors.levelOverride = "Senioridade é obrigatória.";
    if (!form.experienceYears.trim()) errors.experienceYears = "Anos de experiência é obrigatório.";
    if (form.about.length > PROFILE_FIELD_LIMITS.about) errors.about = `Sobre você deve ter no máximo ${PROFILE_FIELD_LIMITS.about} caracteres.`;
    if (form.photoUrl.length > PROFILE_FIELD_LIMITS.url) errors.photoUrl = `URL da foto de perfil deve ter no máximo ${PROFILE_FIELD_LIMITS.url} caracteres.`;
    if (form.linkedinUrl.length > PROFILE_FIELD_LIMITS.url) errors.linkedinUrl = `LinkedIn deve ter no máximo ${PROFILE_FIELD_LIMITS.url} caracteres.`;
    if (form.githubUrl.length > PROFILE_FIELD_LIMITS.url) errors.githubUrl = `GitHub deve ter no máximo ${PROFILE_FIELD_LIMITS.url} caracteres.`;
    if (skillCount === 0) errors.hardSkills = "Adicione pelo menos uma hard skill.";
    return errors;
}

export function validateProfileDetails(form: ProfileFormState): ProfileFormErrors {
    void form;
    return {};
}
