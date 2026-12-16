import { useRef, useState } from "react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button, FloatingActionButton, Input, Select, Section, Textarea } from "@/components/ui";
import {
    StackInput,
    AREA_OPTIONS,
    EXPERIENCE_OPTIONS,
    useMeuPerfilEditar,
    ProfileTabButton,
    NIVEL_OPTIONS,
    PROFILE_FIELD_LIMITS,
} from "@/features/profiles";
import { useQuery } from "@tanstack/react-query";
import { skillsApi } from "@/features/skills";

type Tab = "identificacao" | "skills" | "links";

export default function MeuPerfilEditar() {
    const navigate = useNavigate();
    const {
        form,
        errors,
        hardSkills,
        setHardSkills,
        updateField,
        handleSave,
        loading,
        isError,
        isFirstSubmit,
        saving,
    } = useMeuPerfilEditar();
    const [tab, setTab] = useState<Tab>("identificacao");
    const formRef = useRef<HTMLDivElement>(null);

    function handleSubmit() {
        const firstError = handleSave();
        if (firstError) {
            setTab(
                firstError === "hardSkills"
                    ? "skills"
                    : firstError === "linkedinUrl" || firstError === "githubUrl"
                        ? "links"
                        : "identificacao",
            );
            showFormValidationErrors(formRef.current);
        }
    }

    const {
        data: activeSkillsPage,
        isError: skillsError,
    } = useQuery({
        queryKey: ["skills", "active", "assessment"],
        queryFn: () => skillsApi.getActiveSkillsPublic(0, 500),
    });
    const activeSkills = activeSkillsPage?.content ?? [];
    const hardSkillsList = activeSkills.filter(
        (skill) => skill.type === "HARD",
    );

    if (loading) {
        return <p className="text-sm text-slate-400">Carregando...</p>;
    }

    if (isError) {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-slate-500">
                    Não foi possível carregar seu perfil. Tente sair e entrar novamente.
                </p>
                <Link to="/meu-perfil" className="text-sm text-pink hover:underline">
                    Voltar para Meu Perfil
                </Link>
            </div>
        );
    }

    return (
        <div ref={formRef} className="flex flex-col gap-6 pb-24">
            {!isFirstSubmit && (
                <div className="flex items-center gap-2">
                    <Link
                        to="/meu-perfil"
                        className="flex items-center gap-2 text-sm font-medium text-gray-400 transition-colors hover:text-gray-600"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Voltar
                    </Link>
                </div>
            )}

            <div>
                <h1
                    className="text-xl font-bold text-gray-900"
                    style={{ fontFamily: "var(--font-syne)" }}
                >
                    {isFirstSubmit ? "Criar perfil" : "Editar perfil"}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                    {isFirstSubmit
                        ? "Este é o seu primeiro contato. Preencha identificação, skills e links."
                        : "Atualize identificação, skills e links."}
                </p>
            </div>

            <div className="-mb-2 flex overflow-x-auto border-b border-slate-200">
                <ProfileTabButton active={tab === "identificacao"} onClick={() => setTab("identificacao")}>
                    Identificação
                </ProfileTabButton>
                <ProfileTabButton active={tab === "skills"} onClick={() => setTab("skills")}>
                    Skills
                </ProfileTabButton>
                <ProfileTabButton active={tab === "links"} onClick={() => setTab("links")}>
                    Links
                </ProfileTabButton>
            </div>

            {tab === "identificacao" && (
                <div className="flex w-full min-w-0 flex-col gap-4">
                    <Section title="Senioridade *">
                        <Select
                            value={form.levelOverride}
                            onChange={(e) => updateField("levelOverride", e.target.value)}
                            options={[{ value: "", label: "Selecione..." }, ...NIVEL_OPTIONS]}
                            aria-label="Senioridade *"
                            error={errors.levelOverride}
                        />
                    </Section>
                    <Section title="Identificação">
                        <Input
                            label="URL da foto de perfil"
                            placeholder="https://..."
                            value={form.photoUrl}
                            onChange={(e) => updateField("photoUrl", e.target.value)}
                            maxLength={PROFILE_FIELD_LIMITS.url}
                            showCounter={false}
                            error={errors.photoUrl}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Select
                                label="Área de atuação *"
                                error={errors.area}
                                options={[{ value: "", label: "Selecione..." }, ...AREA_OPTIONS]}
                                value={form.area}
                                onChange={(e) => updateField("area", e.target.value)}
                            />
                            <Select
                                label="Anos de experiência *"
                                error={errors.experienceYears}
                                options={[{ value: "", label: "Selecione..." }, ...EXPERIENCE_OPTIONS]}
                                value={form.experienceYears}
                                onChange={(e) => updateField("experienceYears", e.target.value)}
                            />
                        </div>
                        <Textarea
                            label="Sobre você"
                            placeholder="Um parágrafo curto descrevendo sua experiência e foco de atuação."
                            rows={3}
                            value={form.about}
                            onChange={(e) => updateField("about", e.target.value)}
                            className="resize-none border-gray-200 text-sm focus:border-pink-500 focus:ring-1 focus:ring-pink-500"
                            maxLength={PROFILE_FIELD_LIMITS.about}
                            showCounter={true}
                            error={errors.about}
                        />
                    </Section>
                </div>
            )}

            {tab === "skills" && (
                <div className="flex w-full min-w-0 flex-col gap-4">
                    {skillsError && (
                        <p className="text-sm text-red-600">
                            Não foi possível carregar as skills.
                        </p>
                    )}
                    <Section title="Stack Tecnológica *">
                        <StackInput
                            error={errors.hardSkills}
                            value={hardSkills}
                            onChange={setHardSkills}
                            skills={hardSkillsList}
                            placeholder="Ex: React, Python, Docker..."
                        />
                    </Section>
                </div>
            )}

            {tab === "links" && (
                <div className="flex w-full min-w-0 flex-col gap-4">
                    <Section title="Links">
                        <Input
                            label="LinkedIn"
                            placeholder="https://linkedin.com/in/..."
                            value={form.linkedinUrl}
                            onChange={(e) => updateField("linkedinUrl", e.target.value)}
                            maxLength={PROFILE_FIELD_LIMITS.url}
                            showCounter={false}
                            error={errors.linkedinUrl}
                        />
                        <Input
                            label="GitHub"
                            placeholder="https://github.com/..."
                            value={form.githubUrl}
                            onChange={(e) => updateField("githubUrl", e.target.value)}
                            maxLength={PROFILE_FIELD_LIMITS.url}
                            showCounter={false}
                            error={errors.githubUrl}
                        />
                    </Section>
                </div>
            )}

            {!isFirstSubmit && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => navigate("/meu-perfil")}
                        disabled={saving}
                    >
                        Cancelar
                    </Button>
                </div>
            )}

            <FloatingActionButton
                label={isFirstSubmit ? "Criar perfil" : "Salvar alterações"}
                loading={saving}
                onClick={handleSubmit}
            />
        </div>
    );
}
