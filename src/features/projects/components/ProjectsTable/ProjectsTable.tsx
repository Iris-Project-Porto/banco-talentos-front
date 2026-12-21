import { Eye, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui";
import { Table } from "@/components/ui/Table/Table";
import type { Project } from "../../types/types";

interface Props {
    data: Project[];
    onView?: (project: Project) => void;
    onEdit?: (project: Project) => void;
    onDelete?: (project: Project) => void;
}

function formatDate(date?: string) {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("pt-BR");
}

export function ProjectsTable({ data, onView, onEdit, onDelete }: Props) {
    const columns = [
        {
            header: "Projeto",
            render: (project: Project) => (
                <div className="min-w-0 max-w-xs">
                    <p className="font-bold text-slate-900 truncate" title={project.name}>
                        {project.name}
                    </p>
                    {project.description && (
                        <p className="text-xs text-slate-500 truncate mt-0.5" title={project.description}>
                            {project.description}
                        </p>
                    )}
                </div>
            ),
        },
        {
            header: "Status",
            render: (project: Project) => (
                <Badge variant={project.active ? "success" : "danger"}>
                    {project.active ? "Ativo" : "Inativo"}
                </Badge>
            ),
        },
        {
            header: "Criado em",
            render: (project: Project) => (
                <span className="text-slate-600">{formatDate(project.createdAt)}</span>
            ),
        },
        {
            header: "Atualizado em",
            render: (project: Project) => (
                <span className="text-slate-600">{formatDate(project.updatedAt)}</span>
            ),
        },
        {
            header: "Ações",
            className: "text-right",
            render: (project: Project) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() => onView?.(project)}
                        className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors p-1.5 rounded-md"
                        title="Visualizar"
                    >
                        <Eye className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onEdit?.(project)}
                        className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors p-1.5 rounded-md"
                        title="Editar"
                    >
                        <Pencil className="w-4 h-4" />
                    </button>
                    {onDelete && (
                        <button
                            type="button"
                            onClick={() => onDelete(project)}
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors p-1.5 rounded-md"
                            title="Excluir"
                            aria-label={`Excluir ${project.name}`}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <Table
            columns={columns}
            data={data}
            keyExtractor={(project) => project.id}
            emptyMessage="Nenhum projeto encontrado"
        />
    );
}
