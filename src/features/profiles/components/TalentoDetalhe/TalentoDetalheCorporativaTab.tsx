import { FloatingActionButton } from "@/components/ui";
import type { ProfileFormState, ResourceEquipment } from "../../types/profile";
import type { ProfileFormUpdater } from "./ContactAddressFields";
import { CorporateCard } from "./CorporateCard";
import { MatriculaStatusFields } from "./MatriculaStatusFields";
import {
  ClientMachinesSection,
  type EquipmentDraft,
} from "./ClientMachinesSection";
import { ProjectDataSection } from "./ProjectDataSection";
import { TechnicalProposalSection } from "./TechnicalProposalSection";
import type { ProfileFormErrors } from "../../validations/profileForms";

interface Props {
  errors?: ProfileFormErrors;
  equipments: ResourceEquipment[];
  onSaveEquipment: (draft: EquipmentDraft, editingId: string | null) => void;
  onDeleteEquipment: (equipment: ResourceEquipment) => void;
  form: ProfileFormState;
  updateField: ProfileFormUpdater;
  saving: boolean;
  onSave: () => void;
  isReadOnly?: boolean;
}

export function TalentoDetalheCorporativaTab({
  errors,
  equipments,
  onSaveEquipment,
  onDeleteEquipment,
  form,
  updateField,
  saving,
  onSave,
  isReadOnly = false,
}: Props) {

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 pb-24">
      <CorporateCard title="Matrícula e Status Geral">
        <MatriculaStatusFields form={form} updateField={updateField} />
      </CorporateCard>

      <CorporateCard title="Máquina do Cliente">
        <ClientMachinesSection
          equipments={equipments}
          onSaveEquipment={onSaveEquipment}
          onDeleteEquipment={onDeleteEquipment}
          disabled={saving}
          hasClientMachine={form.hasClientMachine}
          onHasClientMachineChange={(v) => updateField("hasClientMachine", v)}
        />
      </CorporateCard>

      <CorporateCard title="Dados do Projeto">
        <ProjectDataSection
          form={form}
          updateField={updateField}
          errors={errors}
        />
      </CorporateCard>

      <CorporateCard title="Proposta Técnica">
        <TechnicalProposalSection
          form={form}
          updateField={updateField}
          errors={errors}
        />
      </CorporateCard>

      {!isReadOnly && (
        <FloatingActionButton
          label={saving ? "Salvando..." : "Salvar alterações"}
          loading={saving}
          onClick={onSave}
        />
      )}
    </div>
  );
}
