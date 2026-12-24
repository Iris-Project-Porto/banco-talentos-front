import { useRef, useState } from "react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, RotateCw } from "lucide-react";
import { ConfirmModal, FloatingActionButton } from "@/components/ui";
import {
  useTalentoDetalhe,
  ProfileTabButton,
  TalentoDetalheHeader,
  TalentoDetalheDadosTab,
  TalentoDetalheSkillsTab,
  TalentoDetalheCorporativaTab,
} from "@/features/profiles";

type Tab = "dados" | "skills" | "corporativa";

export default function TalentoDetalhe() {
  const { id } = useParams<{ id: string }>();

  const {
    profile,
    form,
    errors,
    stacks,
    equipments,
    saving,
    reactivating,
    loading,
    setStacks,
    updateField,
    upsertEquipment,
    equipmentToDelete,
    setEquipmentToDelete,
    deletingEquipment,
    confirmDeleteEquipment,
    handleSave,
    reactivateProfile,
  } = useTalentoDetalhe(id);

  const [tab, setTab] = useState<Tab>("dados");
  const formRef = useRef<HTMLDivElement>(null);
  const isReadOnly = profile?.status === "INACTIVE";

  function handleSubmit() {
    if (isReadOnly) return;
    const firstError = handleSave();
    if (firstError) {
      setTab("corporativa");
      showFormValidationErrors(formRef.current);
    }
  }

  if (loading || !profile) {
    return <p className="text-gray-400 text-sm">Carregando...</p>;
  }

  return (
    <div ref={formRef} className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Link
          to="/admin/talentos"
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-600 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Link>
      </div>

      <TalentoDetalheHeader profile={profile} form={form} />

      <div className="flex border-b border-slate-200 -mb-2">
        <ProfileTabButton active={tab === "dados"} onClick={() => setTab("dados")}>
          Dados Básicos
        </ProfileTabButton>
        <ProfileTabButton active={tab === "skills"} onClick={() => setTab("skills")}>
          Skills
        </ProfileTabButton>
        <ProfileTabButton active={tab === "corporativa"} onClick={() => setTab("corporativa")}>
          Informações do Recurso
        </ProfileTabButton>
      </div>

      <fieldset
        disabled={isReadOnly}
        className={`m-0 min-w-0 w-full border-0 p-0 ${
          isReadOnly
            ? "opacity-50 [&_:disabled]:opacity-100 [&_select:disabled]:appearance-none"
            : ""
        }`}
      >
        {tab === "dados" && (
          <TalentoDetalheDadosTab
            form={form}
            updateField={updateField}
            saving={saving}
            onSave={handleSubmit}
            isReadOnly={isReadOnly}
          />
        )}

        {tab === "skills" && (
          <TalentoDetalheSkillsTab
            form={form}
            stacks={stacks}
            setStacks={setStacks}
            onSoftSkillsChange={(softSkills) => updateField("softSkills", softSkills)}
            saving={saving}
            onSave={handleSubmit}
            isReadOnly={isReadOnly}
          />
        )}

        {tab === "corporativa" && (
          <TalentoDetalheCorporativaTab
            errors={errors}
            equipments={equipments}
            onSaveEquipment={upsertEquipment}
            onDeleteEquipment={setEquipmentToDelete}
            form={form}
            updateField={updateField}
            saving={saving}
            onSave={handleSubmit}
            isReadOnly={isReadOnly}
          />
        )}
      </fieldset>
      {isReadOnly && (
        <FloatingActionButton
          label={reactivating ? "Reativando..." : "Reativar"}
          icon={<RotateCw className="h-4 w-4" aria-hidden="true" />}
          loading={reactivating}
          onClick={reactivateProfile}
        />
      )}
      {equipmentToDelete && (
        <ConfirmModal
          title="Excluir máquina?"
          message={`Deseja realmente excluir a máquina "${equipmentToDelete.tag || equipmentToDelete.hostname || equipmentToDelete.assetNumber || equipmentToDelete.id}"? A exclusão será imediata, sem precisar salvar o recurso.`}
          confirmLabel="Excluir"
          loading={deletingEquipment}
          onConfirm={confirmDeleteEquipment}
          onClose={() => {
            if (!deletingEquipment) setEquipmentToDelete(null);
          }}
        />
      )}
    </div>
  );
}
