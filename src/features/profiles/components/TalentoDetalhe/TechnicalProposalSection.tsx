import { Input, Select, Textarea } from "@/components/ui";
import { TECHNICAL_PROPOSAL_STATUS_OPTIONS } from "../../profile";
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
                    label="Status da Proposta Técnica"
                    value={form.technicalProposalStatus}
                    error={errors.technicalProposalStatus}
                    onChange={(e) => updateField("technicalProposalStatus", e.target.value)}
                    options={[
                        { value: "", label: "Selecione" },
                        ...TECHNICAL_PROPOSAL_STATUS_OPTIONS,
                    ]}
                />
                <Input
                    label="Número da Proposta Técnica"
                    value={form.technicalProposalNumber}
                    error={errors.technicalProposalNumber}
                    onChange={(e) => updateField("technicalProposalNumber", e.target.value)}
                    placeholder="Número da Proposta Técnica"
                    maxLength={30}
                    showCounter={false}
                />
                <Input
                    label="Data do Envio"
                    type="date"
                    value={form.technicalProposalSentAt}
                    error={errors.technicalProposalSentAt}
                    onChange={(e) => updateField("technicalProposalSentAt", e.target.value)}
                />
            </div>
            <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Observações</span>
                <Textarea
                    aria-invalid={!!errors.technicalProposalNotes}
                    aria-describedby={errors.technicalProposalNotes ? "proposal-notes-error" : undefined}
                    className="min-h-[96px] w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-500"
                    value={form.technicalProposalNotes}
                    onChange={(e) => updateField("technicalProposalNotes", e.target.value)}
                    maxLength={1000}
                    showCounter={true}
                />
                {errors.technicalProposalNotes && (
                    <span id="proposal-notes-error" className="text-xs text-red-500">{errors.technicalProposalNotes}</span>
                )}
            </label>
        </>
    );
}
