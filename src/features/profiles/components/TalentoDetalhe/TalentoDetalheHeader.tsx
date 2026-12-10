import { Avatar, Tag } from "@/components/ui";
import { EXPERIENCE_OPTIONS, NIVEL_LABELS, NIVEL_STYLE, RESOURCE_STATUS_LABELS } from "../../profile";
import type { ProfileFormState, UserProfile } from "../../types/profile";

interface Props {
    profile: UserProfile;
    form: ProfileFormState;
}

export function TalentoDetalheHeader({ profile, form }: Props) {
    const isAtivo = profile.status === "ACTIVE";
    const rawResourceStatus = profile.resourceStatus;
    const normalizedResourceStatus = rawResourceStatus === "ALLOCATED" ? "ALLOCATED" : "AVAILABLE";
    const isAllocated = normalizedResourceStatus === "ALLOCATED";
    const resourceStatusLabel = RESOURCE_STATUS_LABELS[normalizedResourceStatus];
    const nivel = form.levelOverride || profile.nivel;
    const ns = nivel ? NIVEL_STYLE[nivel] : null;
    const expLabel =
        EXPERIENCE_OPTIONS.find((o) => String(o.value) === String(form.experienceYears))?.label ?? "";

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4">
            <Avatar name={profile.name ?? "?"} photoUrl={profile.photoUrl} size={56} />
            <div className="flex-1 min-w-0 w-full">
                <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                            <h1
                                className="text-xl font-bold text-gray-900"
                                style={{ fontFamily: "var(--font-syne)" }}
                            >
                                {profile.name}
                            </h1>
                            <Tag kind={isAllocated ? "status-info" : "status-success"}>
                                {resourceStatusLabel}
                            </Tag>
                        </div>
                        <p className="text-sm text-gray-400">{profile.email}</p>
                        {form.registrationNumber?.trim() && (
                            <p className="mt-0.5 text-sm font-medium text-slate-600">
                                Matrícula: {form.registrationNumber.trim()}
                            </p>
                        )}
                        {form.area && <p className="text-sm text-gray-500 mt-0.5">{form.area}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {ns && nivel && (
                            <span
                                className="px-2.5 py-1 rounded-full text-xs font-medium"
                                style={{ background: ns.bg, color: ns.color }}
                            >
                                {NIVEL_LABELS[nivel] ?? nivel}
                            </span>
                        )}
                        <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                                isAtivo ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
                            }`}
                        >
                            {isAtivo ? "Ativo" : "Não ativo"}
                        </span>
                    </div>
                </div>
                {expLabel && <p className="text-xs text-gray-400 mt-1">{expLabel} de experiência</p>}
            </div>
        </div>
    );
}
