import type {
  AuthResponse,
  BookAppointmentInput,
  CreatePrescriptionInput,
  LoginInput,
  MedicalRecordInput,
  MedicationInput,
  PatientProfileInput,
  RegisterInput,
  TriageRequest,
  TriageResult,
  UpdateDoctorProfileInput,
  UpdateMedicationInput,
} from "@meditrack/shared";

/** A file to upload — a web File/Blob, or an RN { uri, name, type } descriptor. */
export type UploadPart =
  | Blob
  | { uri: string; name: string; type: string };

export interface TokenStore {
  getAccess(): string | null | Promise<string | null>;
  getRefresh(): string | null | Promise<string | null>;
  set(tokens: { accessToken: string; refreshToken: string }): void | Promise<void>;
  clear(): void | Promise<void>;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  tokens: TokenStore;
  onAuthLost?: () => void;
}

export class ApiClient {
  private baseUrl: string;
  private tokens: TokenStore;
  private onAuthLost?: () => void;
  private refreshing: Promise<void> | null = null;

  constructor(opts: ApiClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.tokens = opts.tokens;
    this.onAuthLost = opts.onAuthLost;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    retry = true
  ): Promise<T> {
    const access = await this.tokens.getAccess();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(access ? { Authorization: `Bearer ${access}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    // A 401 from the auth endpoints themselves means "bad credentials" —
    // surface the server message, never run the refresh/retry flow.
    const isAuthEndpoint = /^\/auth\/(login|register|refresh)$/.test(path);

    if (res.status === 401 && retry && !isAuthEndpoint) {
      const ok = await this.tryRefresh();
      if (ok) return this.request<T>(method, path, body, false);
      await this.tokens.clear();
      this.onAuthLost?.();
      throw new ApiError(401, "Session expired");
    }

    if (res.status === 204) return undefined as T;

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(res.status, (json as any).error ?? res.statusText, (json as any).details);
    }
    return json as T;
  }

  private async tryRefresh(): Promise<boolean> {
    if (this.refreshing) {
      await this.refreshing;
      return Boolean(await this.tokens.getAccess());
    }
    const refreshToken = await this.tokens.getRefresh();
    if (!refreshToken) return false;

    this.refreshing = (async () => {
      const res = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        await this.tokens.clear();
        return;
      }
      const data = (await res.json()) as AuthResponse;
      await this.tokens.set(data);
    })().finally(() => {
      this.refreshing = null;
    });

    await this.refreshing;
    return Boolean(await this.tokens.getAccess());
  }

  // ---- auth ----
  async register(input: RegisterInput) {
    await this.tokens.clear(); // drop any stale session before a fresh one
    const data = await this.request<AuthResponse>("POST", "/auth/register", input);
    await this.tokens.set(data);
    return data;
  }
  async login(input: LoginInput) {
    await this.tokens.clear();
    const data = await this.request<AuthResponse>("POST", "/auth/login", input);
    await this.tokens.set(data);
    return data;
  }
  async logout() {
    const refreshToken = await this.tokens.getRefresh();
    if (refreshToken) await this.request("POST", "/auth/logout", { refreshToken }, false).catch(() => {});
    await this.tokens.clear();
  }
  me() {
    return this.request<{ user: any }>("GET", "/auth/me");
  }

  // ---- patient profile / vault (step 2) ----
  getProfile() {
    return this.request<any>("GET", "/profile");
  }
  updateProfile(input: PatientProfileInput) {
    return this.request<any>("PUT", "/profile", input);
  }
  addMedicalRecord(input: MedicalRecordInput) {
    return this.request<any>("POST", "/profile/records", input);
  }
  deleteMedicalRecord(id: string) {
    return this.request<void>("DELETE", `/profile/records/${id}`);
  }
  addMedication(input: MedicationInput) {
    return this.request<any>("POST", "/profile/medications", input);
  }
  updateMedication(id: string, input: UpdateMedicationInput) {
    return this.request<any>("PATCH", `/profile/medications/${id}`, input);
  }
  deleteMedication(id: string) {
    return this.request<void>("DELETE", `/profile/medications/${id}`);
  }

  async uploadFile(part: UploadPart): Promise<{ url: string; name: string; size: number }> {
    const access = await this.tokens.getAccess();
    const form = new FormData();
    // Blob (web) vs { uri, name, type } (React Native) — both accepted by FormData.
    form.append("file", part as unknown as Blob);
    const res = await fetch(`${this.baseUrl}/uploads`, {
      method: "POST",
      headers: access ? { Authorization: `Bearer ${access}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new ApiError(res.status, (j as any).error ?? "Upload failed");
    }
    return res.json();
  }

  // ---- discovery + booking (step 3) ----
  triage(input: TriageRequest) {
    return this.request<TriageResult>("POST", "/appointments/triage", input);
  }
  searchDoctors(params: { specialties?: string[]; city?: string; area?: string }) {
    const q = new URLSearchParams();
    params.specialties?.forEach((s) => q.append("specialties", s));
    if (params.city) q.set("city", params.city);
    if (params.area) q.set("area", params.area);
    return this.request<any[]>("GET", `/doctors?${q.toString()}`);
  }
  getDoctor(id: string) {
    return this.request<any>("GET", `/doctors/${id}`);
  }
  doctorSlots(doctorId: string) {
    return this.request<{ start: string; end: string }[]>(
      "GET",
      `/appointments/doctor/${doctorId}/slots`
    );
  }
  bookAppointment(input: BookAppointmentInput) {
    return this.request<any>("POST", "/appointments", input);
  }
  myAppointments() {
    return this.request<any[]>("GET", "/appointments/mine");
  }

  // ---- doctor side (step 5) ----
  getDoctorProfile() {
    return this.request<any>("GET", "/doctor/me");
  }
  updateDoctorProfile(input: UpdateDoctorProfileInput) {
    return this.request<any>("PATCH", "/doctor/me", input);
  }
  doctorAppointments() {
    return this.request<any[]>("GET", "/appointments/doctor");
  }
  appointmentSummary(id: string) {
    return this.request<any>("GET", `/appointments/${id}/summary`);
  }
  createPrescription(input: CreatePrescriptionInput) {
    return this.request<any>("POST", "/prescriptions", input);
  }
  async extractPrescription(part: UploadPart): Promise<{
    url: string;
    items: { drug: string; dose: string; frequency: string; durationDays: number | null; confidence: number }[];
    diagnosisNotes: string;
    unreadableSections: string[];
  }> {
    const access = await this.tokens.getAccess();
    const form = new FormData();
    form.append("file", part as unknown as Blob);
    const res = await fetch(`${this.baseUrl}/prescriptions/extract`, {
      method: "POST",
      headers: access ? { Authorization: `Bearer ${access}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new ApiError(res.status, (j as any).error ?? "Extraction failed");
    }
    return res.json();
  }
  getPrescription(appointmentId: string) {
    return this.request<any>("GET", `/prescriptions/${appointmentId}`);
  }

  // ---- notifications (step 6) ----
  notifications() {
    return this.request<any[]>("GET", "/notifications");
  }
  markNotificationRead(id: string) {
    return this.request<void>("POST", `/notifications/${id}/read`);
  }
}

export type { AuthResponse };
