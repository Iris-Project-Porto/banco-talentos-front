import { FloatingActionButton } from "@/components/ui";
import type { ProfileFormState, ResourceEquipment } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import { CorporateCard } from "./CorporateCard";
import { MatriculaStatusFields } from "./MatriculaStatusFields";
import { ClientMachinesSection, type EquipmentDraft } from "./ClientMachinesSection";
import { ProjectDataSection } from "./ProjectDataSection";
import { TechnicalProposalSection } from "./TechnicalProposalSection";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
    errors?: ProfileFormErrors;
    equipments: ResourceEquipment[];
    onSaveEquipment: (draft: EquipmentDraft, editingId: string | null) => void;
    form: ProfileFormState;
    updateField: ProfileFormUpdater;
    saving: boolean;
    onSave: () => void;
}

export function TalentoDetalheCorporativaTab({
    errors,
    equipments,
    onSaveEquipment,
    form,
    updateField,
    saving,
    onSave,
}: Props) {
    const showRegistrationDetails = form.registrationStatus !== "NOT_REQUIRED";

    return (
        <div className="flex w-full min-w-0 flex-col gap-5 pb-24">
            <CorporateCard title="Matrícula e Status Geral">
                <MatriculaStatusFields
                    form={form}
                    updateField={updateField}
                    errors={errors}
                />
            </CorporateCard>

            {showRegistrationDetails && (
                <>
                    <CorporateCard title="Máquina do Cliente">
                        <ClientMachinesSection
                            equipments={equipments}
                            onSaveEquipment={onSaveEquipment}
                            hasClientMachine={form.hasClientMachine}
                            onHasClientMachineChange={(v) => updateField("hasClientMachine", v)}
                        />
                    </CorporateCard>

                    <CorporateCard title="Dados do Projeto">
                        <ProjectDataSection form={form} updateField={updateField} errors={errors} />
                    </CorporateCard>

                    <CorporateCard title="Proposta Técnica">
                        <TechnicalProposalSection form={form} updateField={updateField} errors={errors} />
                    </CorporateCard>
                </>
            )}

            <FloatingActionButton
                label={saving ? "Salvando..." : "Salvar alterações"}
                loading={saving}
                onClick={onSave}
            />
        </div>
    );
}
