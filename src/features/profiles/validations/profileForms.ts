import type { ProfileFormState } from "../types/profile";

export type ProfileFormErrors = Partial<Record<keyof ProfileFormState, string>>;
export type MyProfileErrors = Partial<Record<"area" | "about" | "experienceYears" | "hardSkills" | "levelOverride", string>>;

export function validateMyProfile(
    form: { area: string; about: string; experienceYears: string; levelOverride: string },
    skillCount: number,
): MyProfileErrors {
    const errors: MyProfileErrors = {};
    if (!form.area.trim()) errors.area = "Área de atuação é obrigatória.";
    if (!form.levelOverride.trim()) errors.levelOverride = "Senioridade é obrigatória.";
    if (!form.experienceYears.trim()) errors.experienceYears = "Anos de experiência é obrigatório.";
    if (form.about.length > 500) errors.about = "Sobre você deve ter no máximo 500 caracteres.";
    if (skillCount === 0) errors.hardSkills = "Adicione pelo menos uma hard skill.";
    return errors;
}

export function validateProfileDetails(form: ProfileFormState): ProfileFormErrors {
    void form;
    return {};
}
