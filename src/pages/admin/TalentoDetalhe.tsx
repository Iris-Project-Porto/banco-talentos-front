import { useRef, useState } from "react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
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
    loading,
    setStacks,
    updateField,
    upsertEquipment,
    handleSave,
  } = useTalentoDetalhe(id);

  const [tab, setTab] = useState<Tab>("dados");
  const formRef = useRef<HTMLDivElement>(null);

  function handleSubmit() {
    const firstError = handleSave();
    if (firstError) {
      setTab(
        ["about", "linkedinUrl", "githubUrl"].includes(firstError)
          ? "dados"
          : "corporativa",
      );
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

      {tab === "dados" && (
        <TalentoDetalheDadosTab
          form={form}
          errors={errors}
          updateField={updateField}
          saving={saving}
          onSave={handleSubmit}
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
        />
      )}

      {tab === "corporativa" && (
        <TalentoDetalheCorporativaTab
          errors={errors}
          equipments={equipments}
          onSaveEquipment={upsertEquipment}
          form={form}
          updateField={updateField}
          saving={saving}
          onSave={handleSubmit}
        />
      )}
    </div>
  );
}
