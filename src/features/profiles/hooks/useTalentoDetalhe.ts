import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import type { StackItem } from "../components/StackInput/StackInput";
import { SOFTSKILLS_LIST } from "../profile";
import { profilesApi } from "../api/profiles.api";
import { getApiError } from "@/lib/axios";
import type {
  EquipmentStatus,
  ProfileFormState,
  ResourceEquipment,
  UserProfile,
} from "../types/profile";
import { formatCep, formatEmail, formatTelephone } from "@/utils/masks";
import { validateProfileDetails, type ProfileFormErrors } from "../validations/profileForms";

const TEMP_EQUIPMENT_PREFIX = "temp-";

interface EquipmentDraftInput {
  tag: string;
  hostname: string;
  assetNumber: string;
  brandOs: string;
  processor: string;
  status: EquipmentStatus;
  notes: string | null;
}

const emptyForm = (): ProfileFormState => ({
  area: "",
  about: "",
  allocationStatus: "",
  careerPath: "",
  experienceYears: "",
  linkedinUrl: "",
  githubUrl: "",
  levelOverride: "",
  registrationNumber: "",
  registrationStatus: "NOT_REQUIRED",
  registrationRequestedAt: "",
  registrationNotes: "",
  hasClientMachine: false,
  contractingArea: "",
  costCenter: "",
  projectEntryDate: "",
  billable: null,
  portoOnboarding: null,
  projectManagerName: "",
  allocationProjectId: "",
  allocationSquadId: "",
  technicalProposalStatus: "",
  technicalProposalNumber: "",
  technicalProposalSentAt: "",
  technicalProposalNotes: "",
  contact: "",
  contactEmail: "",
  phone: "",
  address: "",
  postalCode: "",
  cityState: "",
  softSkills: [],
});

function emptyToNull(value: string) {
  return value?.trim() ? value : null;
}

function toEquipmentPayload(equipment: ResourceEquipment): EquipmentDraftInput {
  const status = equipment.status ?? "REQUEST_IN_PROGRESS";
  return {
    tag: equipment.tag ?? "",
    hostname: equipment.hostname ?? "",
    assetNumber: equipment.assetNumber ?? "",
    brandOs: equipment.brandOs ?? "",
    processor: equipment.processor ?? "",
    status,
    notes: status === "INACTIVE" ? equipment.notes?.trim() || null : null,
  };
}

function hasEquipmentChanged(
  current: ResourceEquipment,
  original: ResourceEquipment,
) {
  const curr = toEquipmentPayload(current);
  const orig = toEquipmentPayload(original);
  return (
    curr.tag !== orig.tag ||
    curr.hostname !== orig.hostname ||
    curr.assetNumber !== orig.assetNumber ||
    curr.brandOs !== orig.brandOs ||
    curr.processor !== orig.processor ||
    curr.status !== orig.status ||
    curr.notes !== orig.notes
  );
}

export function useTalentoDetalhe(id: string | undefined) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stacks, setStacks] = useState<StackItem[]>([]);
  const [initialEquipments, setInitialEquipments] = useState<ResourceEquipment[]>([]);
  const [equipments, setEquipments] = useState<ResourceEquipment[]>([]);
  const [equipmentToDelete, setEquipmentToDelete] = useState<ResourceEquipment | null>(null);
  const equipmentSnapshot = useRef<{ id: string | undefined; items: ResourceEquipment[] }>({ id, items: [] });
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ProfileFormState>(emptyForm());
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateProfileDetails(form) : {};

  useEffect(() => setSubmitted(false), [id]);

  const { data: fetchedProfile, isLoading: loading } = useQuery({
    queryKey: ["talento", id],
    queryFn: () => profilesApi.getProfileById(id!),
    enabled: !!id,
  });

  const { data: fetchedEquipments } = useQuery<ResourceEquipment[]>({
    queryKey: ["profile-equipments", id],
    queryFn: () => profilesApi.listEquipments(id!),
    enabled: !!id,
  });

  useEffect(() => {
    const previous = equipmentSnapshot.current;
    const next = fetchedEquipments ?? [];
    // Preserve as edições locais das outras máquinas ao atualizar a lista após excluir.
    setEquipments((current) => {
      if (previous.id !== id) return next;
      return [
        ...next.map((item) => {
          const draft = current.find((equipment) => equipment.id === item.id);
          const original = previous.items.find((equipment) => equipment.id === item.id);
          return draft && original && hasEquipmentChanged(draft, original) ? draft : item;
        }),
        ...current.filter((item) => item.id.startsWith(TEMP_EQUIPMENT_PREFIX)),
      ];
    });
    setInitialEquipments(next);
    equipmentSnapshot.current = { id, items: next };
  }, [id, fetchedEquipments]);

  useEffect(() => {
    if (!fetchedProfile) return;

    const p = fetchedProfile as UserProfile;
    const loadedStacks: StackItem[] = [];
    const loadedSofts: { name: string; level: number }[] = [];

    p.skills?.forEach((ps: any) => {
      const skillName = ps.skill?.name ?? ps.name ?? "";
      const level = Number(ps.proficiencyLevel ?? ps.level ?? 5);

      const isSoftSkill =
        SOFTSKILLS_LIST.some(
          (soft) => soft.toUpperCase() === skillName.toUpperCase(),
        ) ||
        ps.skill?.type === "SOFT" ||
        ps.type === "SOFT";

      if (isSoftSkill) {
        loadedSofts.push({ name: skillName, level });
      } else {
        loadedStacks.push({ name: skillName, level });
      }
    });

    setProfile(p);
    setStacks(loadedStacks);
    setForm({
      area: p.area ?? "",
      about: p.about ?? "",
      allocationStatus: p.allocationStatus || "Disponível (Bench)",
      careerPath: p.careerPath ?? "",
      experienceYears: p.experienceYears ?? "",
      linkedinUrl: p.linkedinUrl ?? "",
      githubUrl: p.githubUrl ?? "",
      levelOverride: p.levelOverride ?? "",
      registrationNumber: p.registrationNumber ?? "",
      registrationStatus: p.registrationStatus ?? "NOT_REQUIRED",
      registrationRequestedAt: p.registrationRequestedAt ?? "",
      registrationNotes: p.registrationNotes ?? "",
      hasClientMachine: p.hasClientMachine ?? false,
      contractingArea: p.contractingArea ?? "",
      costCenter: p.costCenter ?? "",
      projectEntryDate: p.projectEntryDate ?? "",
      billable: p.billable ?? null,
      portoOnboarding: p.portoOnboarding ?? null,
      projectManagerName: p.projectManagerName ?? "",
      allocationProjectId: p.allocationProjectId ?? "",
      allocationSquadId: p.allocationSquadId ?? "",
      technicalProposalStatus: p.technicalProposalStatus ?? "",
      technicalProposalNumber: p.technicalProposalNumber ?? "",
      technicalProposalSentAt: p.technicalProposalSentAt ?? "",
      technicalProposalNotes: p.technicalProposalNotes ?? "",
      contact: p.contact ?? "",
      contactEmail: formatEmail(p.contactEmail ?? ""),
      phone: formatTelephone(p.phone ?? ""),
      address: p.address ?? "",
      postalCode: formatCep(p.postalCode ?? ""),
      cityState: p.cityState ?? "",
      softSkills: loadedSofts,
    });
  }, [fetchedProfile]);

  const updateField = <K extends keyof ProfileFormState>(
    field: K,
    value: ProfileFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const upsertEquipment = (
    draft: EquipmentDraftInput,
    editingId: string | null,
  ) => {
    const normalizedDraft = {
      ...draft,
      notes: draft.notes ?? undefined,
    };

    if (editingId) {
      setEquipments((prev) =>
        prev.map((item) =>
          item.id === editingId ? { ...item, ...normalizedDraft } : item,
        ),
      );
      return;
    }

    const tempEquipment: ResourceEquipment = {
      id: `${TEMP_EQUIPMENT_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      ...normalizedDraft,
    };

    setEquipments((prev) => [...prev, tempEquipment]);
  };
  const saveMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: any;
    }) => {
      const updated = await profilesApi.updateProfile(id, payload);

      const nextInitial = [...initialEquipments];
      const nextEquipments = [...equipments];

      for (let i = 0; i < nextEquipments.length; i++) {
        const item = nextEquipments[i];
        const equipmentPayload = toEquipmentPayload(item);

        if (item.id.startsWith(TEMP_EQUIPMENT_PREFIX)) {
          const created = await profilesApi.createEquipment(id, equipmentPayload);
          if (created?.id) {
            nextEquipments[i] = created;
            nextInitial.push(created);
            setEquipments([...nextEquipments]);
            setInitialEquipments([...nextInitial]);
          }
        } else {
          const original = nextInitial.find((orig) => orig.id === item.id);
          if (!original || hasEquipmentChanged(item, original)) {
            const saved = await profilesApi.updateEquipment(
              id,
              item.id,
              equipmentPayload,
            );
            const resolvedSaved: ResourceEquipment = saved?.id
              ? saved
              : {
                ...item,
                ...equipmentPayload,
                notes: equipmentPayload.notes ?? undefined,
              };
            const origIdx = nextInitial.findIndex((orig) => orig.id === item.id);
            if (origIdx >= 0) {
              nextInitial[origIdx] = resolvedSaved;
            } else {
              nextInitial.push(resolvedSaved);
            }
            setEquipments([...nextEquipments]);
            setInitialEquipments([...nextInitial]);
          }
        }
      }

      return updated;
    },
    onSuccess: (updated, variables) => {
      setSubmitted(false);
      setProfile(updated);
      queryClient.invalidateQueries({ queryKey: ["talento", variables.id] });
      queryClient.invalidateQueries({
        queryKey: ["profile-equipments", variables.id],
      });
      queryClient.invalidateQueries({ queryKey: ["profiles-catalog"] });
      toast.success("Dados salvos com sucesso.");
    },
    onError: () => {
      toast.error(
        "Ocorreu um erro ao atualizar o recurso. Por favor, tente novamente.",
      );
    },
  });
  const reactivateMutation = useMutation({
    mutationFn: (profileId: string) =>
      profilesApi.updateProfile(profileId, { status: "ACTIVE" }),
    onSuccess: async (_, profileId) => {
      setProfile((current) => current ? { ...current, status: "ACTIVE" } : current);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["talento", profileId] }),
        queryClient.invalidateQueries({ queryKey: ["profiles-catalog"] }),
      ]);
      toast.success("Recurso reativado com sucesso.");
    },
    onError: (error) => {
      toast.error(getApiError(error, "Não foi possível reativar o recurso."));
    },
  });
  const deleteEquipmentMutation = useMutation({
    mutationFn: async ({ profileId, equipmentId }: { profileId: string; equipmentId: string }) => {
      if (equipmentId.startsWith(TEMP_EQUIPMENT_PREFIX)) return;
      await queryClient.cancelQueries({ queryKey: ["profile-equipments", profileId] });
      await profilesApi.deleteEquipment(profileId, equipmentId);
    },
    onSuccess: (_, { profileId, equipmentId }) => {
      setEquipments((current) => current.filter((item) => item.id !== equipmentId));
      setInitialEquipments((current) => current.filter((item) => item.id !== equipmentId));
      if (!equipmentId.startsWith(TEMP_EQUIPMENT_PREFIX)) {
        queryClient.setQueryData<ResourceEquipment[]>(["profile-equipments", profileId], (current) =>
          current?.filter((item) => item.id !== equipmentId),
        );
      }
      setEquipmentToDelete(null);
      toast.success("Máquina excluída com sucesso.");
    },
    onError: (error) => {
      toast.error(getApiError(error, "Não foi possível excluir a máquina."));
    },
  });

  const confirmDeleteEquipment = () => {
    if (!id || !equipmentToDelete || deleteEquipmentMutation.isPending || saveMutation.isPending) return;
    deleteEquipmentMutation.mutate({ profileId: id, equipmentId: equipmentToDelete.id });
  };

  const reactivateProfile = () => {
    if (!id || profile?.status !== "INACTIVE" || reactivateMutation.isPending) return;
    reactivateMutation.mutate(id);
  };

  const handleSave = () => {
    if (!id || saveMutation.isPending || deleteEquipmentMutation.isPending) return;

    const registrationRequired = form.registrationStatus !== "NOT_REQUIRED";
    const validationErrors = validateProfileDetails(form);
    setSubmitted(true);
    const firstError = Object.keys(validationErrors)[0] as keyof ProfileFormErrors | undefined;
    if (firstError) return firstError;

    const payload = {
      ...form,
      resourceStatus: undefined,
      projectManagerName: undefined,
      allocationProjectId: undefined,
      allocationSquadId: undefined,
      levelOverride: form.levelOverride || null,
      registrationNumber: registrationRequired ? form.registrationNumber : null,
      registrationRequestedAt: registrationRequired
        ? emptyToNull(form.registrationRequestedAt)
        : null,
      registrationNotes: registrationRequired ? form.registrationNotes : null,
      projectEntryDate: emptyToNull(form.projectEntryDate),
      technicalProposalSentAt: emptyToNull(form.technicalProposalSentAt),
      technicalProposalStatus: emptyToNull(form.technicalProposalStatus),
      technicalProposalNumber: emptyToNull(form.technicalProposalNumber),
      skills: stacks.map((s) => ({
        name: s.name,
        type: "HARD",
        proficiencyLevel: s.level,
      })),
      softSkills: form.softSkills.map((s) => ({
        name: s.name,
        type: "SOFT",
        proficiencyLevel: s.level,
      })),
      status: profile?.status,
    };
    saveMutation.mutate({ id, payload });
  };

  return {
    errors,
    profile,
    form,
    stacks,
    equipments,
    saving: saveMutation.isPending || deleteEquipmentMutation.isPending,
    reactivating: reactivateMutation.isPending,
    reactivateProfile,
    equipmentToDelete,
    setEquipmentToDelete,
    deletingEquipment: deleteEquipmentMutation.isPending,
    confirmDeleteEquipment,
    loading,
    setStacks,
    updateField,
    upsertEquipment,
    handleSave,
  };
}
