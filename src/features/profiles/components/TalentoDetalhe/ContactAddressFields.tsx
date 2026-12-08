import { Input } from "@/components/ui";
import { formatCep, formatEmail, formatTelephone } from "@/utils/masks";
import { PROFILE_LIMITS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormErrors } from "../../validations/profileForms";

export type ContactAddressForm = Pick<
    ProfileFormState,
    "contactEmail" | "phone" | "address" | "postalCode" | "cityState"
>;

export type ContactAddressUpdater = <K extends keyof ContactAddressForm>(
    field: K,
    value: ContactAddressForm[K],
) => void;

export type ProfileFormUpdater = <K extends keyof ProfileFormState>(
    field: K,
    value: ProfileFormState[K],
) => void;

interface Props {
    errors?: ProfileFormErrors;
    form: ContactAddressForm;
    updateField: ContactAddressUpdater;
}

export function ContactAddressFields({ form, updateField, errors = {} }: Props) {
    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                    <Input
                        label="E-mail"
                        type="email"
                        value={form.contactEmail}
                        error={errors.contactEmail}
                        onChange={(e) => updateField("contactEmail", formatEmail(e.target.value))}
                        placeholder="nome@empresa.com"
                        maxLength={PROFILE_LIMITS.EMAIL}
                        showCounter
                    />
                </div>
                <Input
                    label="Telefone"
                    value={form.phone}
                    error={errors.phone}
                    onChange={(e) => updateField("phone", formatTelephone(e.target.value))}
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                    maxLength={PROFILE_LIMITS.PHONE}
                />
            </div>

            <Input
                label="Endereço"
                value={form.address}
                error={errors.address}
                onChange={(e) => updateField("address", e.target.value)}
                maxLength={PROFILE_LIMITS.ADDRESS}
                showCounter
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                    label="CEP"
                    value={form.postalCode}
                    error={errors.postalCode}
                    onChange={(e) => updateField("postalCode", formatCep(e.target.value))}
                    placeholder="00000-000"
                    inputMode="numeric"
                    maxLength={PROFILE_LIMITS.POSTAL_CODE}
                />
                <div className="sm:col-span-2">
                    <Input
                        label="Cidade / UF"
                        value={form.cityState}
                        error={errors.cityState}
                        onChange={(e) => updateField("cityState", e.target.value)}
                        placeholder="São Paulo / SP"
                        maxLength={PROFILE_LIMITS.CITY_STATE}
                        showCounter
                    />
                </div>
            </div>
        </div>
    );
}
