import { Input, Select, Textarea } from "@/components/ui";
import { PROFILE_LIMITS, TECHNICAL_PROPOSAL_STATUS_OPTIONS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
    errors?: ProfileFormErrors;
    form: ProfileFormState;
    updateField: ProfileFormUpdater;
}

export function TechnicalProposalSection({ form, updateField, errors = {} }: Props) {
    return (
        <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select
                    label="Status da Proposta Técnica *"
                    value={form.technicalProposalStatus}
                    error={errors.technicalProposalStatus}
                    onChange={(e) => updateField("technicalProposalStatus", e.target.value)}
                    options={[
                        { value: "", label: "Selecione" },
                        ...TECHNICAL_PROPOSAL_STATUS_OPTIONS,
                    ]}
                />
                <Input
                    label="Número da Proposta Técnica *"
                    value={form.technicalProposalNumber}
                    error={errors.technicalProposalNumber}
                    onChange={(e) => updateField("technicalProposalNumber", e.target.value)}
                    placeholder="Número da Proposta Técnica"
                    maxLength={PROFILE_LIMITS.TECHNICAL_PROPOSAL_NUMBER}
                    showCounter
                />
                <Input
                    label="Data do Envio *"
                    type="date"
                    value={form.technicalProposalSentAt}
                    error={errors.technicalProposalSentAt}
                    onChange={(e) => updateField("technicalProposalSentAt", e.target.value)}
                />
            </div>
            <Textarea
                label="Observações *"
                className="min-h-[96px] resize-y"
                value={form.technicalProposalNotes}
                error={errors.technicalProposalNotes}
                onChange={(e) => updateField("technicalProposalNotes", e.target.value)}
                maxLength={PROFILE_LIMITS.TECHNICAL_PROPOSAL_NOTES}
            />
        </>
    );
}
