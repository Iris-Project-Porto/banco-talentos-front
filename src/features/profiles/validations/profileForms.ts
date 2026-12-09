import type { ProfileFormState } from "../types/profile";
import { PROFILE_LIMITS } from "../profile";

export type ProfileFormErrors = Partial<Record<keyof ProfileFormState, string>>;
export type MyProfileErrors = Partial<Record<
    "area" | "experienceYears" | "hardSkills" | "photoUrl" | "about" | "linkedinUrl" | "githubUrl",
    string
>>;

interface MyProfileValidationValues {
    area: string;
    experienceYears: string;
    photoUrl?: string;
    about?: string;
    linkedinUrl?: string;
    githubUrl?: string;
}

function setMaxLengthError<Field extends string>(
    errors: Partial<Record<Field, string>>,
    field: Field,
    value: string,
    limit: number,
) {
    if (value.length > limit) errors[field] = `Máximo de ${limit} caracteres.`;
}

export function validateMyProfile(form: MyProfileValidationValues, skillCount: number): MyProfileErrors {
    const errors: MyProfileErrors = {};
    if (!form.area.trim()) errors.area = "Área de atuação é obrigatória.";
    if (!form.experienceYears.trim()) errors.experienceYears = "Anos de experiência é obrigatório.";
    if (skillCount === 0) errors.hardSkills = "Adicione pelo menos uma hard skill.";
    setMaxLengthError(errors, "photoUrl", form.photoUrl ?? "", PROFILE_LIMITS.PHOTO_URL);
    setMaxLengthError(errors, "about", form.about ?? "", PROFILE_LIMITS.ABOUT);
    setMaxLengthError(errors, "linkedinUrl", form.linkedinUrl ?? "", PROFILE_LIMITS.LINKEDIN_URL);
    setMaxLengthError(errors, "githubUrl", form.githubUrl ?? "", PROFILE_LIMITS.GITHUB_URL);
    return errors;
}

export function validateProfileDetails(form: ProfileFormState): ProfileFormErrors {
    const errors: ProfileFormErrors = {};

    setMaxLengthError(errors, "about", form.about, PROFILE_LIMITS.ABOUT);
    setMaxLengthError(errors, "linkedinUrl", form.linkedinUrl, PROFILE_LIMITS.LINKEDIN_URL);
    setMaxLengthError(errors, "githubUrl", form.githubUrl, PROFILE_LIMITS.GITHUB_URL);
    setMaxLengthError(errors, "contactEmail", form.contactEmail, PROFILE_LIMITS.EMAIL);
    setMaxLengthError(errors, "phone", form.phone, PROFILE_LIMITS.PHONE);
    setMaxLengthError(errors, "address", form.address, PROFILE_LIMITS.ADDRESS);
    setMaxLengthError(errors, "postalCode", form.postalCode, PROFILE_LIMITS.POSTAL_CODE);
    setMaxLengthError(errors, "cityState", form.cityState, PROFILE_LIMITS.CITY_STATE);
    if (form.registrationStatus === "NOT_REQUIRED") return errors;

    setMaxLengthError(errors, "registrationNumber", form.registrationNumber, PROFILE_LIMITS.REGISTRATION_NUMBER);
    setMaxLengthError(errors, "registrationNotes", form.registrationNotes, PROFILE_LIMITS.REGISTRATION_NOTES);
    setMaxLengthError(errors, "contractingArea", form.contractingArea, PROFILE_LIMITS.CONTRACTING_AREA);
    setMaxLengthError(errors, "costCenter", form.costCenter, PROFILE_LIMITS.COST_CENTER);
    setMaxLengthError(errors, "technicalProposalNumber", form.technicalProposalNumber, PROFILE_LIMITS.TECHNICAL_PROPOSAL_NUMBER);
    setMaxLengthError(errors, "technicalProposalNotes", form.technicalProposalNotes, PROFILE_LIMITS.TECHNICAL_PROPOSAL_NOTES);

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
