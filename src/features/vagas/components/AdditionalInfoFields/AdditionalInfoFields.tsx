import { useFormContext } from "react-hook-form";
import { type VagaFormData, VAGA_FIELD_LIMITS } from "../../validations/validations";
import { Textarea } from "@/components/ui";

export function AdditionalInfoFields({ canEdit }: { canEdit: boolean }) {
    const { register, formState: { errors } } = useFormContext<VagaFormData>();

    return (
        <fieldset disabled={!canEdit} className="flex flex-col gap-4">
            <Textarea
                label="Descrição da Vaga (Opcional)"
                className="min-h-[80px] resize-y"
                placeholder="Conteúdo principal..."
                maxLength={VAGA_FIELD_LIMITS.description}
                error={errors.description?.message}
                {...register("description")}
            />
            <Textarea
                label="Anotações Internas (Exclusivo RH) (Opcional)"
                className="min-h-[60px] resize-y"
                placeholder="Notas de alinhamento..."
                maxLength={VAGA_FIELD_LIMITS.notes}
                error={errors.notes?.message}
                {...register("notes")}
            />
        </fieldset>
    );
}