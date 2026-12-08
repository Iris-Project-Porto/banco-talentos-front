import { Input, Select, Textarea } from "@/components/ui";
import { PROFILE_LIMITS, REGISTRATION_STATUS_OPTIONS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
    errors?: ProfileFormErrors;
    form: ProfileFormState;
    updateField: ProfileFormUpdater;
}

export function MatriculaStatusFields({ form, updateField, errors = {} }: Props) {
    const showRegistrationDetails = form.registrationStatus !== "NOT_REQUIRED";

    return (
        <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                <Select
                    label="Status da Matrícula"
                    value={form.registrationStatus}
                    onChange={(e) => updateField("registrationStatus", e.target.value)}
                    options={REGISTRATION_STATUS_OPTIONS}
                />
                {showRegistrationDetails && (
                    <>
                        <Input
                            label="Data da Solicitação"
                            type="date"
                            value={form.registrationRequestedAt}
                            onChange={(e) => updateField("registrationRequestedAt", e.target.value)}
                        />
                        <Input
                            label="Nº da Matrícula"
                            value={form.registrationNumber}
                            error={errors.registrationNumber}
                            onChange={(e) => updateField("registrationNumber", e.target.value)}
                            placeholder="Nº da Matrícula"
                            maxLength={PROFILE_LIMITS.REGISTRATION_NUMBER}
                            showCounter
                        />
                    </>
                )}
            </div>
            {showRegistrationDetails && (
                <Textarea
                    label="Observações da Matrícula"
                    className="min-h-[96px] resize-y"
                    value={form.registrationNotes}
                    error={errors.registrationNotes}
                    onChange={(e) => updateField("registrationNotes", e.target.value)}
                    maxLength={PROFILE_LIMITS.REGISTRATION_NOTES}
                />
            )}
        </>
    );
}