import { FloatingActionButton, Input, Select, Section, Textarea } from "@/components/ui";
import { AREA_OPTIONS, EXPERIENCE_OPTIONS, NIVEL_OPTIONS } from "../../profile";
import type { ProfileFormState } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";

interface Props {
    form: ProfileFormState;
    updateField: ProfileFormUpdater;
    saving: boolean;
    onSave: () => void;
    isReadOnly?: boolean;
}

export function TalentoDetalheDadosTab({
    form,
    updateField,
    saving,
    onSave,
    isReadOnly = false,
}: Props) {
    return (
        <div className="flex w-full min-w-0 flex-col gap-4 pb-24">
            <Section title="Senioridade *">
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
                    <label className="mb-1 block text-xs text-gray-400">Sobre</label>
                    <Textarea
                     value={form.about}
                        onChange={(e) => updateField("about", e.target.value)}
                        rows={3}
                        className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-pink-400"
                        maxLength={1000}
                        showCounter={true}                    
                    />
                </div>
            </Section>
            <Section title="Links">
                <Input
                    label="LinkedIn"
                    value={form.linkedinUrl}
                    onChange={(e) => updateField("linkedinUrl", e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                />
                <Input
                    label="GitHub"
                    value={form.githubUrl}
                    onChange={(e) => updateField("githubUrl", e.target.value)}
                    placeholder="https://github.com/..."
                />
            </Section>

            {!isReadOnly && (
                <FloatingActionButton
                    label="Salvar alterações"
                    loading={saving}
                    onClick={onSave}
                />
            )}
        </div>
    );
}
