import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { showFormValidationErrors } from "@/utils/formValidation";
import { Button, Input, Select, Badge } from "@/components/ui";
import { Table } from "@/components/ui/Table/Table";
import { EQUIPMENT_STATUS_LABELS, EQUIPMENT_STATUS_OPTIONS } from "../../profile";
import type { EquipmentStatus, ResourceEquipment } from "../../types/profile";
import { YesNoRadio } from "./YesNoRadio";

export interface EquipmentDraft {
    tag: string;
    hostname: string;
    assetNumber: string;
    brandOs: string;
    processor: string;
    status: EquipmentStatus;
    notes: string | null;
}

const emptyEquipmentForm = {
    tag: "",
    hostname: "",
    assetNumber: "",
    brandOs: "",
    processor: "",
    status: "REQUEST_IN_PROGRESS" as EquipmentStatus,
    notes: "",
};

const EQUIPMENT_STATUS_BADGE: Record<EquipmentStatus, "pending" | "info" | "success" | "danger"> = {
    REQUEST_IN_PROGRESS: "pending",
    REQUESTED: "pending",
    WITHDRAWN: "info",
    SENT_TO_RESOURCE: "info",
    IN_USE: "success",
    RETURNED: "info",
    INACTIVE: "danger",
};

interface Props {
    equipments: ResourceEquipment[];
    onSaveEquipment: (draft: EquipmentDraft, editingId: string | null) => void;
    onDeleteEquipment: (equipment: ResourceEquipment) => void;
    disabled?: boolean;
    hasClientMachine: boolean;
    onHasClientMachineChange: (value: boolean) => void;
}

export function ClientMachinesSection({
    equipments,
    onSaveEquipment,
    onDeleteEquipment,
    disabled = false,
    hasClientMachine,
    onHasClientMachineChange,
}: Props) {
    const [equipmentForm, setEquipmentForm] = useState(emptyEquipmentForm);
    const [editingEquipmentId, setEditingEquipmentId] = useState<string | null>(null);
    const [showEquipmentForm, setShowEquipmentForm] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const formRef = useRef<HTMLDivElement>(null);
    const notesError = submitted && equipmentForm.status === "INACTIVE" && !equipmentForm.notes.trim()
        ? "Informe a observação quando o status da máquina for Inativo."
        : undefined;

    useEffect(() => {
        if (editingEquipmentId && !equipments.some((item) => item.id === editingEquipmentId)) {
            setEditingEquipmentId(null);
            setShowEquipmentForm(false);
            setEquipmentForm(emptyEquipmentForm);
            setSubmitted(false);
        }
    }, [equipments, editingEquipmentId]);

    function openCreateEquipment() {
        setSubmitted(false);
        setEditingEquipmentId(null);
        setEquipmentForm(emptyEquipmentForm);
        setShowEquipmentForm(true);
    }

    function openEditEquipment(equipment: ResourceEquipment) {
        setSubmitted(false);
        setEditingEquipmentId(equipment.id);
        setEquipmentForm({
            tag: equipment.tag ?? "",
            hostname: equipment.hostname ?? "",
            assetNumber: equipment.assetNumber ?? "",
            brandOs: equipment.brandOs ?? "",
            processor: equipment.processor ?? "",
            status: equipment.status ?? "REQUEST_IN_PROGRESS",
            notes: equipment.notes ?? "",
        });
        setShowEquipmentForm(true);
    }

    function handleSaveLocal() {
        setSubmitted(true);
        if (equipmentForm.status === "INACTIVE" && !equipmentForm.notes.trim()) {
            showFormValidationErrors(formRef.current);
            return;
        }

        onSaveEquipment(
            {
                ...equipmentForm,
                notes: equipmentForm.status === "INACTIVE" ? equipmentForm.notes.trim() : null,
            },
            editingEquipmentId,
        );

        setShowEquipmentForm(false);
        setEditingEquipmentId(null);
        setEquipmentForm(emptyEquipmentForm);
    }

    return (
        <>
            <YesNoRadio
                label="Possui máquina do cliente?"
                value={hasClientMachine}
                onChange={(v) => {
                    onHasClientMachineChange(v);
                    if (!v) {
                        setShowEquipmentForm(false);
                        setEditingEquipmentId(null);
                    }
                }}
            />

            {hasClientMachine && (
                <div className="flex flex-col gap-4 border-t border-slate-100 pt-4">
                    <div>
                        <h4 className="text-sm font-semibold text-slate-800">Cadastro de Máquinas</h4>
                        <p className="mt-1 text-xs text-slate-500">
                            Cadastre uma ou mais máquinas vinculadas a este recurso.
                        </p>
                    </div>

                    <Table<ResourceEquipment>
                        columns={[
                            { header: "Tag / Nº de Série", render: (row) => row.tag || "—" },
                            { header: "Hostname", render: (row) => row.hostname || "—" },
                            { header: "Nº do Ativo", render: (row) => row.assetNumber || "—" },
                            { header: "Marca e SO", render: (row) => row.brandOs || "—" },
                            { header: "Processador", render: (row) => row.processor || "—" },
                            {
                                header: "Status da Máquina",
                                render: (row) => (
                                    <Badge
                                        variant={EQUIPMENT_STATUS_BADGE[row.status] ?? "info"}
                                        className={
                                            row.status === "RETURNED"
                                                ? "!bg-slate-100 !text-slate-600"
                                                : undefined
                                        }
                                    >
                                        {EQUIPMENT_STATUS_LABELS[row.status] ?? row.status}
                                    </Badge>
                                ),
                            },
                            {
                                header: "Ações",
                                render: (row) => (
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            className="text-sm font-medium text-sky-600 hover:underline"
                                            onClick={() => openEditEquipment(row)}
                                        >
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => onDeleteEquipment(row)}
                                            title="Excluir"
                                            aria-label={`Excluir máquina ${row.tag || row.hostname || row.assetNumber || row.id}`}
                                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors p-1.5 rounded-md disabled:opacity-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ),
                            },
                        ]}
                        data={equipments}
                        keyExtractor={(row) => row.id}
                        emptyMessage="Nenhuma máquina cadastrada."
                    />

                    {showEquipmentForm ? (
                        <div ref={formRef} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
                            <Input
                                label="Tag / Número de Série do Notebook"
                                value={equipmentForm.tag}
                                max={50}
                                onChange={(e) => setEquipmentForm((p) => ({ ...p, tag: e.target.value }))}
                            />
                            <Input
                                label="Hostname do Notebook"
                                maxLength={63}
                                value={equipmentForm.hostname}
                                onChange={(e) => setEquipmentForm((p) => ({ ...p, hostname: e.target.value }))}
                            />
                            <Input
                            maxLength={30}
                                label="Número do Ativo"
                                value={equipmentForm.assetNumber}
                                onChange={(e) => setEquipmentForm((p) => ({ ...p, assetNumber: e.target.value }))}
                            />
                            <Input
                            maxLength={100}
                                label="Marca e Sistema Operacional"
                                value={equipmentForm.brandOs}
                                onChange={(e) => setEquipmentForm((p) => ({ ...p, brandOs: e.target.value }))}
                            />
                            <Input
                            maxLength={100}
                                label="Processador"
                                value={equipmentForm.processor}
                                onChange={(e) => setEquipmentForm((p) => ({ ...p, processor: e.target.value }))}
                            />
                            <Select
                                label="Status da Máquina *"
                                value={equipmentForm.status}
                                onChange={(e) => {
                                    const status = e.target.value as EquipmentStatus;
                                    setEquipmentForm((p) => ({
                                        ...p,
                                        status,
                                        notes: status === "INACTIVE" ? p.notes : "",
                                    }));
                                }}
                                options={EQUIPMENT_STATUS_OPTIONS}
                            />
                            {equipmentForm.status === "INACTIVE" && (
                                <label className="flex flex-col gap-1.5 md:col-span-2">
                                    <span className="text-xs font-medium text-slate-600">Observação *</span>
                                    <textarea
                                        aria-required="true"
                                        aria-invalid={!!notesError}
                                        aria-describedby={notesError ? "equipment-notes-error" : undefined}
                                        className="min-h-[96px] w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-500"
                                        value={equipmentForm.notes}
                                        onChange={(e) =>
                                            setEquipmentForm((p) => ({ ...p, notes: e.target.value }))
                                        }
                                        placeholder="Informe o motivo da inativação"
                                    />
                                    {notesError && <span id="equipment-notes-error" className="text-xs text-red-500">{notesError}</span>}
                                </label>
                            )}
                            <div className="flex items-end gap-2 md:col-span-2">
                                <Button
                                    type="button"
                                    variant="primary"
                                    onClick={handleSaveLocal}
                                    disabled={disabled}
                                >
                                    {editingEquipmentId ? "Atualizar Máquina" : "Salvar Máquina"}
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        setShowEquipmentForm(false);
                                        setEditingEquipmentId(null);
                                        setEquipmentForm(emptyEquipmentForm);
                                    }}
                                >
                                    Cancelar
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <Button type="button" variant="secondary" onClick={openCreateEquipment} disabled={disabled}>
                                + Adicionar Máquina
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
