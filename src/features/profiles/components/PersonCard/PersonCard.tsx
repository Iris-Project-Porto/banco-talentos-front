import { Link } from "react-router-dom";
import { Ban, Trash2 } from "lucide-react";
import { Avatar, Badge, Tag } from "@/components/ui";
import { NIVEL_LABELS, RESOURCE_STATUS_LABELS } from "../../profile";
import type { ProfileSkill } from "../../types/profile";

interface Props {
  id: string;
  isActive?: boolean;
  name: string;
  email?: string;
  photoUrl?: string;
  area?: string;
  nivel?: string;
  allocationStatus?: string;
  resourceStatus?: string;
  skills?: ProfileSkill[];
  createdAt?: string;
  href?: string;
  registrationStatus?: string;
  status?: "ACTIVE" | "INACTIVE" | "PENDING" | string;
  onDeactivate?: () => void;
  onDelete?: () => void;
}

const NIVEL_BADGE: Record<string, "senior" | "pleno" | "junior"> = {
  Sr: "senior", Pleno: "pleno", Jr: "junior",
};

const ALOC_TAG: Record<string, "status-success" | "status-info" | "status-warning" | "status-alert"> = {
  "Disponível (Bench)": "status-success",
  "Alocado Integral (100%)": "status-info",
  "Alocado Parcial": "status-warning",
  "Em Transição (saindo de projeto)": "status-alert",
};

const ALOC_LABEL: Record<string, string> = {
  "Disponível (Bench)": "Disponível",
  "Alocado Integral (100%)": "Integral",
  "Alocado Parcial": "Parcial",
  "Em Transição (saindo de projeto)": "Em Transição",
};

const RESOURCE_STATUS_TAG: Record<string, "area" | "status-success" | "status-info" | "status-warning"> = {
  AVAILABLE: "status-success",
  ALLOCATED: "status-info",
  PENDING_REGISTRATION: "status-warning",
  INACTIVE: "area",
};

const REG_STATUS_TAG: Record<string, "status-success" | "status-info" | "status-warning" | "status-alert"> = {
  "APPROVED": "status-success",
  "REQUESTED": "status-info",
  "AWAITING_APPROVAL": "status-warning",
  "REJECTED": "status-alert",
};

const REG_STATUS_LABEL: Record<string, string> = {
  "NOT_REQUESTED": "Matrícula Não Solicitada",
  "REQUESTED": "Matrícula Solicitada",
  "AWAITING_APPROVAL": "Matrícula Pendente",
  "APPROVED": "Matrícula Aprovada",
  "REJECTED": "Matrícula Recusada",
};

export function PersonCard({
  id,
  name,
  email,
  photoUrl,
  area,
  nivel,
  allocationStatus,
  resourceStatus,
  skills,
  createdAt,
  href,
  registrationStatus,
  status,
  isActive,
  onDeactivate,
  onDelete,
}: Props) {
  const badgeVariant = nivel ? NIVEL_BADGE[nivel] : undefined;

  const isInactiveStatus = status === "INACTIVE";
  const resourceLabel = isInactiveStatus ? RESOURCE_STATUS_LABELS.INACTIVE : resourceStatus ? RESOURCE_STATUS_LABELS[resourceStatus] : undefined;
  const resourceTagKind = isInactiveStatus ? RESOURCE_STATUS_TAG.INACTIVE : resourceStatus ? RESOURCE_STATUS_TAG[resourceStatus] : undefined;

  const allocationTagKind = allocationStatus ? ALOC_TAG[allocationStatus] : undefined;
  const allocationLabel = allocationStatus
    ? (ALOC_LABEL[allocationStatus] ?? allocationStatus.split(" ")[0])
    : undefined;

  const regLabel = registrationStatus ? REG_STATUS_LABEL[registrationStatus] : undefined;
  const regTagKind = registrationStatus ? REG_STATUS_TAG[registrationStatus] : undefined;

  const hardSkills = skills?.filter((ps) => ps.type !== "SOFT" && ps.skill?.type !== "SOFT") || [];

  const isPendingRegistration = resourceStatus === "PENDING_REGISTRATION";
  const isInactive = isInactiveStatus || isActive === false;
  const showDeactivate = Boolean(isActive && onDeactivate);
  const actionsPadding = showDeactivate && onDelete ? "pr-16" : showDeactivate || onDelete ? "pr-8" : "";
  const cardClassName = `bg-white border border-slate-200 rounded-xl shadow-card p-5 flex flex-col gap-4 transition-all ${
    isPendingRegistration
      ? "cursor-default"
      : "hover:shadow-card-hover hover:-translate-y-px cursor-pointer"
  } ${isPendingRegistration || isInactive ? "opacity-50" : ""}`;

  const content = (
    <>
      <div className={`flex items-start gap-3 ${actionsPadding}`}>
        <Avatar name={name} photoUrl={photoUrl} size={44} />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-base text-slate-900 truncate">{name}</p>
          {email && <p className="text-xs text-slate-400 truncate">{email}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {area && <Tag kind="area">{area}</Tag>}
        {badgeVariant && nivel && (
          <Badge variant={badgeVariant} className="shrink-0">{NIVEL_LABELS[nivel] ?? nivel}</Badge>
        )}
        {resourceLabel && resourceTagKind ? (
          <Tag kind={resourceTagKind}>{resourceLabel}</Tag>
        ) : allocationTagKind && allocationLabel ? (
          <Tag kind={allocationTagKind}>{allocationLabel}</Tag>
        ) : null}
        {regLabel && regTagKind ? (
          <Tag kind={regTagKind}>{regLabel}</Tag>
        ) : regLabel ? (
          <span className="inline-flex items-center text-xs bg-slate-100 text-slate-500 rounded-full px-2.5 py-[3px] font-semibold">{regLabel}</span>
        ) : null}
      </div>

      {hardSkills.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {hardSkills.slice(0, 4).map((ps, i) => (
            <Tag key={i} kind="skill">{ps.skill?.name || ps.name}</Tag>
          ))}
          {hardSkills.length > 4 && (
            <span className="text-xs text-slate-400 px-2 py-0.5">+{hardSkills.length - 4}</span>
          )}
        </div>
      )}

      {createdAt && (
        <p className="text-xs text-slate-400 mt-auto pt-1">
          Desde {new Date(createdAt).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
        </p>
      )}
    </>
  );

  return (
    <div className="relative">
      {isPendingRegistration ? (
        <div className={cardClassName}>{content}</div>
      ) : (
        <Link
          to={href ?? `/admin/talentos/${id}`}
          className={cardClassName}
        >
          {content}
        </Link>
      )}
      {(showDeactivate || onDelete) && (
        <div className="absolute right-3 top-4 z-10 flex items-center gap-1">
          {showDeactivate && (
            <button
              type="button"
              onClick={onDeactivate}
              aria-label={`Inativar ${name}`}
              title="Inativar perfil"
              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-md transition-colors"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Excluir ${name}`}
              title="Excluir"
              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-md transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
