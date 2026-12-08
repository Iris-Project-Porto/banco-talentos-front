import { FloatingActionButton, Input, Select, Section, Textarea } from "@/components/ui";
import { AREA_OPTIONS, EXPERIENCE_OPTIONS, NIVEL_OPTIONS, PROFILE_LIMITS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
    form: ProfileFormState;
    errors?: ProfileFormErrors;
    updateField: ProfileFormUpdater;
    saving: boolean;
    onSave: () => void;
}

export function TalentoDetalheDadosTab({
    form,
    errors = {},
    updateField,
    saving,
    onSave,
}: Props) {
    return (
        <div className="flex w-full min-w-0 flex-col gap-4 pb-24">
            <Section title="Override de nível">
                <Select
                    value={form.levelOverride}
                    onChange={(e) => updateField("levelOverride", e.target.value)}
                    options={NIVEL_OPTIONS}
                />
            </Section>
            <Section title="Identificação">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                        label="Área"
                        value={form.area}
                        onChange={(e) => updateField("area", e.target.value)}
                        options={[{ value: "", label: "-" }, ...AREA_OPTIONS]}
                    />
                    <Select
                        label="Anos de experiência"
                        value={String(form.experienceYears)}
                        onChange={(e) => updateField("experienceYears", e.target.value)}
                        options={[{ value: "", label: "-" }, ...EXPERIENCE_OPTIONS]}
                    />
                </div>
                <div className="mt-2">
                    <Textarea
                        label="Sobre"
                        value={form.about}
                        error={errors.about}
                        onChange={(e) => updateField("about", e.target.value)}
                        rows={3}
                        maxLength={PROFILE_LIMITS.ABOUT}
                    />
                </div>
            </Section>
            <Section title="Links">
                <Input
                    label="LinkedIn"
                    value={form.linkedinUrl}
                    error={errors.linkedinUrl}
                    onChange={(e) => updateField("linkedinUrl", e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    maxLength={PROFILE_LIMITS.LINKEDIN_URL}
                    showCounter
                />
                <Input
                    label="GitHub"
                    value={form.githubUrl}
                    error={errors.githubUrl}
                    onChange={(e) => updateField("githubUrl", e.target.value)}
                    placeholder="https://github.com/..."
                    maxLength={PROFILE_LIMITS.GITHUB_URL}
                    showCounter
                />
            </Section>

            <FloatingActionButton
                label="Salvar alterações"
                loading={saving}
                onClick={onSave}
            />
        </div>
    );
}
