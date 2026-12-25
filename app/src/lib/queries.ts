import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BookAppointmentInput,
  CreatePrescriptionInput,
  MedicalRecordInput,
  MedicationInput,
  PatientProfileInput,
  UpdateDoctorProfileInput,
  UpdateMedicationInput,
} from "@meditrack/shared";
import type { UploadPart } from "@meditrack/api-client";
import { useAuth } from "./auth";

export function useVault() {
  const { api } = useAuth();
  return useQuery({ queryKey: ["vault"], queryFn: () => api.getProfile() });
}

export function useUpdateProfile() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PatientProfileInput) => api.updateProfile(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}

export function useAddMedication() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MedicationInput) => api.addMedication(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}

export function useUpdateMedication() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateMedicationInput }) =>
      api.updateMedication(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}

export function useDeleteMedication() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteMedication(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}

export function useTriage() {
  const { api } = useAuth();
  return useMutation({ mutationFn: (text: string) => api.triage({ text }) });
}

export function useDoctorSearch() {
  const { api } = useAuth();
  return useMutation({
    mutationFn: (p: { specialties?: string[]; city?: string; area?: string }) =>
      api.searchDoctors(p),
  });
}

export function useDoctor(id: string) {
  const { api } = useAuth();
  return useQuery({ queryKey: ["doctor", id], queryFn: () => api.getDoctor(id), enabled: !!id });
}

export function useDoctorSlots(id: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["doctorSlots", id],
    queryFn: () => api.doctorSlots(id),
    enabled: !!id,
  });
}

export function useBookAppointment() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BookAppointmentInput) => api.bookAppointment(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myAppointments"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMyAppointments() {
  const { api } = useAuth();
  return useQuery({ queryKey: ["myAppointments"], queryFn: () => api.myAppointments() });
}

export function useDoctorAppointments() {
  const { api } = useAuth();
  return useQuery({ queryKey: ["doctorAppointments"], queryFn: () => api.doctorAppointments() });
}

export function useAppointmentSummary(id: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["appointmentSummary", id],
    queryFn: () => api.appointmentSummary(id),
    enabled: !!id,
    // summary is generated async; poll while it's still pending
    refetchInterval: (q) =>
      (q.state.data as any)?.summary?.status === "pending" ? 3000 : false,
  });
}

export function useExtractPrescription() {
  const { api } = useAuth();
  return useMutation({ mutationFn: (part: UploadPart) => api.extractPrescription(part) });
}

export function useCreatePrescription() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePrescriptionInput) => api.createPrescription(input),
    onSuccess: (_data, vars) => {
      // appointmentSummary is keyed by the string route param, not the numeric id
      qc.invalidateQueries({ queryKey: ["appointmentSummary", String(vars.appointmentId)] });
      qc.invalidateQueries({ queryKey: ["doctorAppointments"] });
    },
  });
}

export function usePrescription(appointmentId: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["prescription", appointmentId],
    queryFn: () => api.getPrescription(appointmentId),
    enabled: !!appointmentId,
    retry: false,
  });
}

export function useNotifications() {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.notifications(),
    refetchInterval: 20000,
  });
}

export function useMarkNotificationRead() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useDoctorProfile() {
  const { api } = useAuth();
  return useQuery({ queryKey: ["doctorProfile"], queryFn: () => api.getDoctorProfile() });
}

export function useUpdateDoctorProfile() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateDoctorProfileInput) => api.updateDoctorProfile(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doctorProfile"] }),
  });
}

export function useAddRecord() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MedicalRecordInput) => api.addMedicalRecord(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}

export function useDeleteRecord() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteMedicalRecord(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault"] }),
  });
}
