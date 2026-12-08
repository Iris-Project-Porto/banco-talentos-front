import { useFormContext } from "react-hook-form";
import { Textarea } from "@/components/ui";
import { VAGA_LIMITS, type VagaFormData } from "../../validations/validations";

export function AdditionalInfoFields({ canEdit }: { canEdit: boolean }) {
    const {
        register,
        formState: { errors },
    } = useFormContext<VagaFormData>();

    return (
        <fieldset disabled={!canEdit} className="flex flex-col gap-4">
            <Textarea
                label="Descrição da Vaga (Opcional)"
                className="min-h-[80px] resize-y"
                placeholder="Conteúdo principal..."
                maxLength={VAGA_LIMITS.DESCRIPTION}
                error={errors.description?.message}
                {...register("description")}
            />
            <Textarea
                label="Anotações Internas (Exclusivo RH) (Opcional)"
                className="min-h-[60px] resize-y"
                placeholder="Notas de alinhamento..."
                maxLength={VAGA_LIMITS.NOTES}
                error={errors.notes?.message}
                {...register("notes")}
            />
        </fieldset>
    );
}