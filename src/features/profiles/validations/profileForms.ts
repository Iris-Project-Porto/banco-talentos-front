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
    const errors: ProfileFormErrors = {};
    if (form.registrationStatus === "NOT_REQUIRED") return errors;

    if (!form.contractingArea.trim()) errors.contractingArea = "Informe a Área Contratante.";
    if (!form.costCenter.trim()) errors.costCenter = "Informe o Centro de Custo.";
    if (!form.projectEntryDate.trim()) errors.projectEntryDate = "Informe a Data de Entrada no Projeto.";
    if (form.billable == null) errors.billable = "Informe se o recurso é Billable.";
    if (form.portoOnboarding == null) errors.portoOnboarding = "Informe se o Onboarding Porto foi realizado.";
    if (!form.technicalProposalStatus.trim()) errors.technicalProposalStatus = "Selecione o Status da Proposta Técnica.";
    if (!form.technicalProposalNumber.trim()) errors.technicalProposalNumber = "Informe o Número da Proposta Técnica.";
    if (!form.technicalProposalSentAt.trim()) errors.technicalProposalSentAt = "Informe a Data do Envio da Proposta Técnica.";
    if (!form.technicalProposalNotes.trim()) errors.technicalProposalNotes = "Informe as Observações da Proposta Técnica.";
    return errors;
}
