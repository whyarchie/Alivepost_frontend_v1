const API_BASE = "/api/v1";
console.log("API_BASE:", API_BASE);


// ─── Generic Fetch Wrapper ─────────────────────────────────────
async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    },
    ...options,
  });

  const json = await res.json();

  if (!res.ok) {
    const firstZodError = Array.isArray(json.errors) ? json.errors[0]?.message : undefined;
    throw new Error(json.message || firstZodError || json.error || `Request failed (${res.status})`);
  }

  return json;
}

// ─── Hospital ──────────────────────────────────────────────────
export async function hospitalLogin(userId: string, password: string) {
  return apiFetch("/hospital/login", {
    method: "POST",
    body: JSON.stringify({ userId, password }),
  });
}

export async function searchHospital(name: string) {
  return apiFetch(`/hospital/search?name=${encodeURIComponent(name)}`);
}

export async function getHospitalById(id: number) {
  return apiFetch(`/hospital/id?key=${id}`);
}

export async function getPatientMedicineForHospital(patientId: number) {
  return apiFetch(`/hospital/patientmedicine?patientId=${patientId}`);
}

// The authenticated hospital's own profile. `balance` is the wallet balance in
// paise; `perDayPatientCost` is in rupees per enrolled patient per day.
export interface HospitalMe {
  id: number;
  name: string;
  helplineNumber: string;
  contactNumber: string;
  email: string;
  address: string;
  userId: string;
  perDayPatientCost: number;
  balance: number;
  logoUrl?: string | null;
  facilities?: string[];
  images?: string[];
  createdAt: string;
  updatedAt: string;
}

// Backend route: GET /hospital/me — requires a hospital token.
export async function getHospitalMe(): Promise<{ success: boolean; data: HospitalMe }> {
  return apiFetch("/hospital/me");
}

export async function updateHospitalMe(payload: {
  logoUrl?: string | null;
  facilities?: string[];
  images?: string[];
}): Promise<{ success: boolean; data: HospitalMe }> {
  return apiFetch("/hospital/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Remove a patient from the authenticated hospital's care.
// Backend decides the scope: if the patient is also enrolled with other
// hospitals only this hospital's conditions are removed
// (data.deleted === "conditions"); otherwise the whole patient is deleted
// (data.deleted === "patient").
export interface HospitalDeletePatientResponse {
  success: boolean;
  data:
    | { deleted: "patient"; patient: { id: number; name: string } }
    | { deleted: "conditions"; patientId: number; conditionsDeleted: number };
}

export async function hospitalDeletePatient(
  patientId: number
): Promise<HospitalDeletePatientResponse> {
  return apiFetch(`/hospital/patient`, {
    method: "DELETE",
    body: JSON.stringify({ patientId }),
  });
}

// ─── Hospital Wallet / Razorpay Payments ───────────────────────
// The Razorpay order returned by the backend. Monetary fields are in the
// smallest currency unit (paise for INR), matching the Razorpay API.
export interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
  created_at: number;
}

// Prefill details for the Razorpay checkout, sourced from the hospital record
// in the database so the payer never has to type their contact/email.
export interface RazorpayPrefill {
  name: string;
  email: string;
  contact: string;
}

// GST breakdown for a wallet top-up. All amounts are in paise, matching
// RazorpayOrder. `baseAmount` is what actually lands in the hospital's wallet
// balance once payment is verified — `gstAmount` is tax, not spendable credit.
export interface RazorpayGstBreakdown {
  baseAmount: number;
  gstAmount: number;
  gstRate: number;
  totalAmount: number;
}

export interface CreateHospitalOrderResponse {
  success: boolean;
  data: {
    order: RazorpayOrder;
    gst: RazorpayGstBreakdown;
    prefill: RazorpayPrefill;
  };
}

// Creates a Razorpay order to top up the authenticated hospital's balance.
// `amount` is in rupees; the backend converts it to paise before creating the
// order (POST /hospital/order).
export async function createHospitalOrder(
  amount: number
): Promise<CreateHospitalOrderResponse> {
  return apiFetch("/hospital/order", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
}

// Fields Razorpay Checkout hands back on a successful payment. Sent to the
// backend so it can verify the signature and credit the balance.
export interface VerifyHospitalPaymentData {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyHospitalPaymentResponse {
  success: boolean;
  data: {
    // true when this payment was already settled (verify is idempotent).
    alreadyProcessed: boolean;
    orderId: string;
    paymentId: string;
    // The hospital's new balance in paise; present only on the first settlement.
    balance?: number;
  };
}

// Verifies a completed Razorpay checkout and credits the hospital balance
// (POST /hospital/verify). Idempotent on the backend.
export async function verifyHospitalPayment(
  data: VerifyHospitalPaymentData
): Promise<VerifyHospitalPaymentResponse> {
  return apiFetch("/hospital/verify", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Patient ───────────────────────────────────────────────────
export interface CreatePatientData {
  name: string;
  dateOfBirth: string;
  bloodGroup: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  mobileNumber: string;
  idType?: string;
  idNumber?: string;
}

export async function createPatient(data: CreatePatientData) {
  return apiFetch("/patient/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function patientLogin(mobileNumber: string, name: string) {
  return apiFetch("/patient/login", {
    method: "POST",
    body: JSON.stringify({ mobileNumber, name }),
  });
}

export async function patientLoginMedicine(mobileNumber: string, name: string) {
  return apiFetch("/patient/loginmedicine", {
    method: "POST",
    body: JSON.stringify({ mobileNumber, name }),
  });
}

export async function searchPatientByMobile(mobile: string) {
  return apiFetch(`/patient/search?mobile=${encodeURIComponent(mobile)}`);
}

export interface PatientsListResponse {
  success: boolean;
  data: {
    patients: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

export async function getPatientList(page = 1, limit = 10): Promise<PatientsListResponse> {
  return apiFetch(`/patient/list?page=${page}&limit=${limit}`);
}

export type PatientStatus = "CRITICAL" | "WATCH" | "STABLE" | "RECOVERED" | "UNKNOWN";
export type PatientTrend = "DECLINING" | "FLAT" | "IMPROVING" | "INSUFFICIENT_DATA";

export interface RecoveryPoint {
  date: string;
  recovery: number | null;
  condition?: string;
}

export interface RecommendedAction {
  priority: "URGENT" | "IMPORTANT" | "ROUTINE";
  action: string;
}

export interface PatientSummary {
  status: PatientStatus;
  statusReason: string;
  trend: PatientTrend;
  criticalInfo: string[];
  recommendedActions: RecommendedAction[];
  summaryMarkdown: string;
  recoveryTrajectory: RecoveryPoint[];
}

export async function getPatientSummary(userId: number): Promise<{ success: boolean; data: PatientSummary }> {
  return apiFetch(`/patient/summary?userId=${userId}`);
}

// ─── Medical History ───────────────────────────────────────────
export interface CreateMedicalHistoryData {
  diseaseId: number;
  patientId: number;
  description?: string;
  startDate: string;
  endDate?: string;
}

export async function createMedicalHistory(data: CreateMedicalHistoryData) {
  return apiFetch("/patient/medicalhistorycreate", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Patient Condition ─────────────────────────────────────────
export interface CreateConditionData {
  patientId: number;
  diseaseId: number;
  hospitalId: number;
  hospitalPatientId: string;
  doctorId: number;
  status: "STABLE" | "CRITICAL" | "RECOVERED";
  startDate: string;
  endDate: string;
}

// What the enrollment cost: days × perDayPatientCost (rupees/day) with half of
// that total deducted from the hospital wallet up front. `totalCost`, `charged`
// and `balance` are in paise.
export interface ConditionBilling {
  days: number;
  perDayPatientCost: number;
  totalCost: number;
  charged: number;
  balance: number;
}

// Creating a condition enrolls the patient and charges the hospital wallet.
// Fails with 402 (surfaced as an Error) when the balance is insufficient.
export async function createPatientCondition(
  data: CreateConditionData
): Promise<{ success: boolean; data: { id: number; HospitalPatientId: string | null; billing?: ConditionBilling } & Record<string, any> }> {
  // Keep the backend typo isolated at the API boundary.
  const { hospitalPatientId, ...conditionData } = data;

  return apiFetch("/patient/condition", {
    method: "POST",
    body: JSON.stringify({ ...conditionData, hostpitalPatientId: hospitalPatientId }),
  });
}

export async function getPatientCondition(id: number) {
  return apiFetch(`/patient/condition/?id=${id}`);
}

export interface ExtendConditionData {
  patientConditionId: number;
  endDate: string;
}

export interface ConditionExtensionBilling {
  addedDays: number;
  perDayPatientCost: number;
  totalCost: number;
  charged: number;
  balance: number;
}

export interface ExtendConditionResponse {
  success: boolean;
  data: {
    id: number;
    startDate: string;
    previousEndDate: string | null;
    endDate: string;
    billing: ConditionExtensionBilling;
  };
}

export async function extendPatientCondition(
  data: ExtendConditionData
): Promise<ExtendConditionResponse> {
  return apiFetch("/patient/condition/extend", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// ─── Condition Invoice / Recommendation Notes ──────────────────
// Fills the doctor's recommendation and/or the invoice instructions on one of
// the hospital's conditions. Only the fields provided are changed. These notes
// are printed on the patient's downloadable invoice.
export interface UpdateConditionRecommendationData {
  conditionId: number;
  doctorRecommendation?: string;
  invoiceRecommendation?: string;
}

export async function updateConditionRecommendation(
  data: UpdateConditionRecommendationData
): Promise<{
  success: boolean;
  data: { id: number; DoctorReccommendation: string | null; invoiceRecommendation: string | null };
}> {
  return apiFetch("/hospital/condition/recommendation", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// ─── Medicine Assignment ───────────────────────────────────────
export interface AssignMedicineData {
  patientConditionId: number;
  medicines: {
    medicineId: number;
    quantity?: number;
    tillDate: string;
    timings: string[];
  }[];
}

export async function assignMedicine(data: AssignMedicineData) {
  return apiFetch("/patient/condition/medicine", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Progress ──────────────────────────────────────────────────
export async function createPatientProgress(data: {
  patientConditionId: number;
  frequency: number;
  totalOccurrences: number;
  questions: any[];
  startDate: string;
}) {
  return apiFetch("/patient/condition/createprogress", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getPatientProgress(conditionId: number) {
  return apiFetch(`/patient/condition/progress?id=${conditionId}`);
}

// ─── Disease ───────────────────────────────────────────────────
export async function getAllDiseases() {
  return apiFetch(`/disease/all`);
}

export async function searchDisease(value: string) {
  return apiFetch(`/disease/search?value=${encodeURIComponent(value)}`);
}

export async function createDisease(data: { name: string; type: "CHRONIC" | "ACUTE"; description?: string }) {
  return apiFetch("/disease/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getDiseaseById(id: number) {
  return apiFetch(`/disease/?id=${id}`);
}

// ─── Medicine ──────────────────────────────────────────────────
export async function getAllMedicines() {
  return apiFetch(`/medicine/all`);
}

export async function searchMedicine(value: string) {
  return apiFetch(`/medicine/search?value=${encodeURIComponent(value)}`);
}

export async function createMedicine(data: {
  brandName: string;
  genericName: string;
  dosageForm: string;
  dosageStrength?: string;
  manufacturer: string;
}) {
  return apiFetch("/medicine/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getMedicineById(id: number) {
  return apiFetch(`/medicine/id?id=${id}`);
}

// ─── Specialization ────────────────────────────────────────────
export interface Specialization {
  id: number;
  name: string;
  description: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export async function getAllSpecializations(): Promise<{
  success: boolean;
  data: Specialization[];
}> {
  return apiFetch("/specialization/all");
}

export async function searchSpecializations(name: string): Promise<{
  success: boolean;
  data: Specialization[];
}> {
  return apiFetch(`/specialization/search?name=${encodeURIComponent(name)}`);
}

export async function createSpecialization(data: {
  name: string;
  description?: string;
}): Promise<{ success: boolean; data: Specialization }> {
  return apiFetch("/specialization/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getSpecializationById(id: number): Promise<{
  success: boolean;
  data: Specialization;
}> {
  return apiFetch(`/specialization/?id=${id}`);
}

// ─── Doctor ────────────────────────────────────────────────────
export const DOCTOR_EDUCATION_VALUES = [
  "MBBS",
  "MD",
  "MS",
  "DM",
  "MCH",
  "DNB",
  "BDS",
  "MDS",
  "BAMS",
  "BHMS",
  "BUMS",
  "BPT",
  "MPT",
  "PHD",
  "DIPLOMA",
  "FELLOWSHIP",
  "OTHER",
] as const;

export type DoctorEducation = (typeof DOCTOR_EDUCATION_VALUES)[number];
export type DoctorGender = "MALE" | "FEMALE" | "OTHER";

export interface Doctor {
  id: number;
  name: string;
  username: string;
  yoe: number;
  about: string | null;
  profileImage?: string | null;
  education: DoctorEducation[];
  specializationId: number;
  specialization: {
    id: number;
    name: string;
    description: string | null;
  };
  gender: DoctorGender;
  registrationNumber: string;
  languages: string[];
  consultationFee: number | null;
  contactEmail: string;
  contactNumber: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DoctorDetails extends Doctor {
  patientConditions?: {
    patient: {
      id: number;
      name: string;
    };
  }[];
}

export interface CreateDoctorData {
  name: string;
  username: string;
  password: string;
  yoe: number;
  about?: string;
  profileImage?: string | null;
  education: DoctorEducation[];
  specializationId: number;
  gender: DoctorGender;
  registrationNumber: string;
  languages?: string[];
  consultationFee?: number;
  contactEmail: string;
  contactNumber: string;
}

export interface AssignDoctorData {
  doctorId?: number;
  username?: string;
  password: string;
}

export async function createDoctor(data: CreateDoctorData): Promise<{
  success: boolean;
  data: Doctor;
}> {
  return apiFetch("/doctor/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function assignDoctor(data: AssignDoctorData): Promise<{
  success: boolean;
  data: Doctor;
}> {
  return apiFetch("/doctor/assign", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeDoctor(doctorId: number): Promise<{
  success: boolean;
  data: Doctor;
}> {
  return apiFetch("/doctor/remove", {
    method: "DELETE",
    body: JSON.stringify({ doctorId }),
  });
}

export async function getAllDoctors(): Promise<{
  success: boolean;
  data: Doctor[];
}> {
  return apiFetch(`/doctor/all`);
}

export async function searchDoctors(name: string): Promise<{
  success: boolean;
  data: Doctor[];
}> {
  return apiFetch(`/doctor/search?name=${encodeURIComponent(name)}`);
}

export async function getDoctorById(id: number): Promise<{
  success: boolean;
  data: DoctorDetails;
}> {
  return apiFetch(`/doctor/?id=${id}`);
}

export interface PublicDoctorHospitalSummary {
  id: number;
  name: string;
  userId?: string;
  logoUrl?: string | null;
  address: string;
  helplineNumber: string;
}

export interface PublicDoctorConditionSummary {
  id: number;
  name: string;
  type: "CHRONIC" | "ACUTE";
  description: string | null;
  curedCount: number;
  totalCount?: number;
}

export interface PublicDoctorBlogSummary {
  id: number;
  slug: string;
  title: string;
  summary: string;
  images: string[];
  publishedAt: string | null;
  createdAt: string;
  disease: {
    id: number;
    name: string;
    type: "CHRONIC" | "ACUTE";
  } | null;
}

export type DoctorVideoSource = "UPLOAD" | "LINK";

export interface PublicDoctorVideoSummary {
  id: number;
  title: string;
  description: string | null;
  topic: string | null;
  sourceType: DoctorVideoSource;
  videoUrl: string;
  thumbnailUrl: string | null;
  durationSec: number | null;
  hospitalId?: number | null;
  hospital?: {
    id: number;
    name: string;
    userId?: string;
  } | null;
  diseaseId: number | null;
  disease: {
    id: number;
    name: string;
    type: "CHRONIC" | "ACUTE";
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorVideoItem extends PublicDoctorVideoSummary {
  doctorId: number;
  published: boolean;
  uploadedByRole: "ADMIN" | "HOSPITAL" | "DOCTOR";
  uploadedById: number;
  doctor: {
    id: number;
    name: string;
    username: string;
    specialization: {
      id: number;
      name: string;
    };
  };
}

export interface DoctorVideoCreatePayload {
  doctorId?: number;
  hospitalId?: number | null;
  diseaseId?: number | null;
  title: string;
  description?: string | null;
  topic?: string | null;
  sourceType: DoctorVideoSource;
  videoUrl: string;
  thumbnailUrl?: string | null;
  durationSec?: number | null;
  published?: boolean;
}

export interface DoctorVideoUpdatePayload {
  hospitalId?: number | null;
  diseaseId?: number | null;
  title?: string;
  description?: string | null;
  topic?: string | null;
  sourceType?: DoctorVideoSource;
  videoUrl?: string;
  thumbnailUrl?: string | null;
  durationSec?: number | null;
  published?: boolean;
}

export interface UploadedDoctorVideo {
  id: string;
  doctorId: number;
  url: string;
  fileName: string;
  mimeType: string;
  byteSize: number;
}

export interface PublicDoctorProfile extends Doctor {
  hospitals: PublicDoctorHospitalSummary[];
  stats: {
    totalCasesTreated: number;
    totalCuredCases: number;
    uniqueConditionsCured: number;
    uniqueConditionsTreated: number;
  };
  curedConditions: PublicDoctorConditionSummary[];
  treatedConditions: Array<PublicDoctorConditionSummary & { totalCount: number }>;
  blogPosts: PublicDoctorBlogSummary[];
  videos?: PublicDoctorVideoSummary[];
}

export async function getPublicDoctorProfile(username: string): Promise<{
  success: boolean;
  data: PublicDoctorProfile;
}> {
  return apiFetch(`/doctor/${encodeURIComponent(username)}`);
}

export interface PublicHospitalDoctorSummary {
  id: number;
  name: string;
  username: string;
  yoe: number;
  about: string | null;
  profileImage?: string | null;
  education: DoctorEducation[];
  gender: DoctorGender;
  languages: string[];
  consultationFee: number | null;
  specialization: {
    id: number;
    name: string;
    description: string | null;
  };
}

export interface PublicHospitalBlogSummary {
  id: number;
  slug: string;
  title: string;
  summary: string;
  images: string[];
  publishedAt: string | null;
  createdAt: string;
  doctor: {
    id: number;
    name: string;
    username: string;
  } | null;
  disease: {
    id: number;
    name: string;
    type: "CHRONIC" | "ACUTE";
  } | null;
}

export interface PublicHospitalVideoSummary {
  id: number;
  title: string;
  description: string | null;
  topic: string | null;
  sourceType: DoctorVideoSource;
  videoUrl: string;
  thumbnailUrl: string | null;
  durationSec: number | null;
  doctor: {
    id: number;
    name: string;
    username: string;
    specialization: {
      id: number;
      name: string;
    };
  };
  disease: {
    id: number;
    name: string;
    type: "CHRONIC" | "ACUTE";
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicHospitalProfile {
  id: number;
  name: string;
  userId: string;
  address: string;
  helplineNumber: string;
  logoUrl?: string | null;
  facilities?: string[];
  images?: string[];
  createdAt: string;
  doctors: PublicHospitalDoctorSummary[];
  blogPosts: PublicHospitalBlogSummary[];
  videos: PublicHospitalVideoSummary[];
  stats: {
    totalDoctors: number;
    totalCasesTreated: number;
    totalCuredCases: number;
    uniqueConditionsCured: number;
    uniqueConditionsTreated: number;
  };
  curedConditions: PublicDoctorConditionSummary[];
  treatedConditions: Array<PublicDoctorConditionSummary & { totalCount: number }>;
}

export async function getPublicHospitalProfile(identifier: string): Promise<{
  success: boolean;
  data: PublicHospitalProfile;
}> {
  return apiFetch(`/hospital/public/${encodeURIComponent(identifier)}`);
}

// ─── Hospital Appointment Bookings ─────────────────────────────
export type BookingTimeSlot = "MORNING" | "AFTERNOON" | "EVENING";
export type BookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export interface CreateHospitalBookingPayload {
  patientName: string;
  mobileNumber: string;
  doctorId?: number | null;
  preferredDate: string;
  timeSlot: BookingTimeSlot;
  reason?: string | null;
}

export interface PublicBookingConfirmation {
  id: number;
  bookingCode: string;
  preferredDate: string;
  timeSlot: BookingTimeSlot;
  reason: string | null;
  status: BookingStatus;
  createdAt: string;
  doctor: {
    id: number;
    name: string;
    username: string;
  } | null;
  hospital: {
    id: number;
    name: string;
    userId: string;
    helplineNumber: string;
    address: string;
  };
}

export interface HospitalBookingItem {
  id: number;
  bookingCode: string;
  hospitalId: number;
  doctorId: number | null;
  patientId: number | null;
  patientName: string;
  mobileNumber: string;
  preferredDate: string;
  timeSlot: BookingTimeSlot;
  reason: string | null;
  status: BookingStatus;
  hospitalNotes: string | null;
  createdAt: string;
  updatedAt: string;
  doctor: {
    id: number;
    name: string;
    username: string;
    specialization: {
      id: number;
      name: string;
    };
  } | null;
  patient: {
    id: number;
    name: string;
    mobileNumber: string;
  } | null;
}

export interface HospitalBookingListResponse {
  bookings: HospitalBookingItem[];
  counts: {
    all: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function createPublicHospitalBooking(
  identifier: string,
  payload: CreateHospitalBookingPayload,
): Promise<{ success: boolean; data: PublicBookingConfirmation }> {
  return apiFetch(`/hospital/public/${encodeURIComponent(identifier)}/bookings`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listHospitalBookings(params?: {
  status?: BookingStatus | "ALL";
  doctorId?: number;
  date?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ success: boolean; data: HospitalBookingListResponse }> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  if (params?.doctorId) qs.set("doctorId", String(params.doctorId));
  if (params?.date) qs.set("date", params.date);
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch(`/hospital/bookings${suffix}`);
}

export async function updateHospitalBookingStatus(
  bookingId: number,
  payload: { status: BookingStatus; hospitalNotes?: string | null },
): Promise<{ success: boolean; data: HospitalBookingItem }> {
  return apiFetch(`/hospital/bookings/${bookingId}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// ─── Profile Media Uploads (Doctor Avatar, Hospital Logo & Gallery) ──
export type ProfileMediaScope =
  | "DOCTOR_AVATAR"
  | "HOSPITAL_LOGO"
  | "HOSPITAL_GALLERY";

export interface UploadedProfileMedia {
  id: string;
  scope: ProfileMediaScope;
  ownerId: number | null;
  url: string;
  fileName: string;
  mimeType: string;
  byteSize: number;
}

function resolveProfileImageMimeType(file: File): string {
  const raw = (file.type || "").split(";", 1)[0]?.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (raw) return raw;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".avif")) return "image/avif";
  return "";
}

function uploadProfileImageDirect(
  endpoint: string,
  file: File,
  mimeType: string,
  onProgress?: (percentage: number) => void,
): Promise<{ success: boolean; data: UploadedProfileMedia }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${API_BASE}${endpoint}`);
    request.withCredentials = true;
    request.setRequestHeader("Content-Type", mimeType);
    request.setRequestHeader("x-file-name", encodeURIComponent(file.name));

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      try {
        const parsed = JSON.parse(request.responseText || "{}");
        if (request.status >= 200 && request.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed.message ||
                parsed.error ||
                `Image upload failed (${request.status})`,
            ),
          );
        }
      } catch {
        reject(new Error(`Image upload failed (${request.status})`));
      }
    };

    request.onerror = () => reject(new Error("Image upload failed"));
    request.send(file);
  });
}

async function uploadProfileImageWithPresign(
  scope: ProfileMediaScope,
  file: File,
  ownerId?: number,
  onProgress?: (percentage: number) => void,
): Promise<{ success: boolean; data: UploadedProfileMedia }> {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
  ];
  const mimeType = resolveProfileImageMimeType(file);
  if (!allowedTypes.includes(mimeType)) {
    throw new Error("Only JPEG, PNG, WebP, GIF, and AVIF images are supported");
  }
  if (file.size === 0 || file.size > 10 * 1024 * 1024) {
    throw new Error("Image must be between 1 byte and 10 MB");
  }

  const isDoctor = scope === "DOCTOR_AVATAR";
  const base = isDoctor ? "/doctor/media" : "/hospital/media";
  const directQuery = isDoctor
    ? ownerId
      ? `?doctorId=${ownerId}`
      : ""
    : `?scope=${scope}${ownerId ? `&hospitalId=${ownerId}` : ""}`;

  try {
    const presignRes = await apiFetch<{
      success: boolean;
      data: {
        id: string;
        uploadUrl: string;
        requiredHeaders: Record<string, string>;
      };
    }>(`${base}/presign`, {
      method: "POST",
      body: JSON.stringify({
        scope,
        ...(ownerId ? { ownerId } : {}),
        fileName: file.name,
        mimeType,
        byteSize: file.size,
      }),
    });

    await putFileWithProgress(
      presignRes.data.uploadUrl,
      file,
      presignRes.data.requiredHeaders,
      onProgress,
    );

    return apiFetch<{ success: boolean; data: UploadedProfileMedia }>(
      `${base}/file/${presignRes.data.id}/confirm`,
      { method: "POST" },
    );
  } catch {
    return uploadProfileImageDirect(
      `${base}/upload${directQuery}`,
      file,
      mimeType,
      onProgress,
    );
  }
}

export async function uploadDoctorProfileImage(
  file: File,
  doctorId?: number,
  onProgress?: (percentage: number) => void,
) {
  return uploadProfileImageWithPresign(
    "DOCTOR_AVATAR",
    file,
    doctorId,
    onProgress,
  );
}

export async function updateDoctorProfileImage(
  doctorId: number,
  profileImage: string | null,
): Promise<{ success: boolean; data: Doctor }> {
  return apiFetch(`/doctor/${doctorId}/profile-image`, {
    method: "PATCH",
    body: JSON.stringify({ profileImage }),
  });
}

export async function uploadHospitalMedia(
  file: File,
  scope: "HOSPITAL_LOGO" | "HOSPITAL_GALLERY",
  onProgress?: (percentage: number) => void,
) {
  return uploadProfileImageWithPresign(scope, file, undefined, onProgress);
}

export async function listDoctorVideos(params?: {
  doctorId?: number;
  hospitalId?: number;
  published?: "true" | "false" | "all";
  search?: string;
}): Promise<{ success: boolean; data: DoctorVideoItem[] }> {
  const qs = new URLSearchParams();
  if (params?.doctorId) qs.set("doctorId", String(params.doctorId));
  if (params?.hospitalId) qs.set("hospitalId", String(params.hospitalId));
  if (params?.published) qs.set("published", params.published);
  if (params?.search) qs.set("search", params.search);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch(`/doctor/videos${suffix}`);
}

export async function createDoctorVideo(
  payload: DoctorVideoCreatePayload,
): Promise<{ success: boolean; data: DoctorVideoItem }> {
  return apiFetch(`/doctor/videos`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateDoctorVideo(
  videoId: number,
  payload: DoctorVideoUpdatePayload,
): Promise<{ success: boolean; data: DoctorVideoItem }> {
  return apiFetch(`/doctor/videos/${videoId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteDoctorVideo(
  videoId: number,
): Promise<{ success: boolean; data: { id: number } }> {
  return apiFetch(`/doctor/videos/${videoId}`, {
    method: "DELETE",
  });
}

function resolveDoctorVideoMimeType(file: File): string {
  const raw = (file.type || "").split(";", 1)[0]?.trim().toLowerCase();
  if (raw === "video/x-m4v") return "video/mp4";
  if (raw) return raw;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".mp4") || lower.endsWith(".m4v")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  return "";
}

function uploadDoctorVideoDirect(
  file: File,
  mimeType: string,
  doctorId?: number,
  onProgress?: (percentage: number) => void,
): Promise<{ success: boolean; data: UploadedDoctorVideo }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const qs = doctorId ? `?doctorId=${encodeURIComponent(String(doctorId))}` : "";
    request.open("POST", `${API_BASE}/doctor/videos/upload${qs}`);
    request.withCredentials = true;
    request.setRequestHeader("Content-Type", mimeType);
    request.setRequestHeader("x-file-name", encodeURIComponent(file.name));

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      try {
        const parsed = JSON.parse(request.responseText || "{}");
        if (request.status >= 200 && request.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed.message ||
                parsed.error ||
                `Video upload failed (${request.status})`,
            ),
          );
        }
      } catch {
        reject(new Error(`Video upload failed (${request.status})`));
      }
    };

    request.onerror = () => reject(new Error("Video upload failed"));
    request.send(file);
  });
}

function putFileWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (percentage: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Cloud upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Cloud upload network error"));
    xhr.send(file);
  });
}

export async function uploadDoctorVideoFile(
  file: File,
  doctorId?: number,
  onProgress?: (percentage: number) => void,
): Promise<{ success: boolean; data: UploadedDoctorVideo }> {
  const allowedTypes = ["video/mp4", "video/webm", "video/quicktime"];
  const mimeType = resolveDoctorVideoMimeType(file);
  if (!allowedTypes.includes(mimeType)) {
    throw new Error("Only MP4, WebM, and MOV short videos are supported");
  }
  if (file.size === 0 || file.size > 50 * 1024 * 1024) {
    throw new Error("Short video must be between 1 byte and 50 MB");
  }

  // Upload directly to Blob/S3 object storage via presigned URL; fall back to
  // backend-to-blob upload only if browser direct PUT is blocked (e.g. CORS).
  try {
    const presignRes = await apiFetch<{
      success: boolean;
      data: {
        id: string;
        uploadUrl: string;
        requiredHeaders: Record<string, string>;
      };
    }>("/doctor/videos/presign", {
      method: "POST",
      body: JSON.stringify({
        ...(doctorId ? { doctorId } : {}),
        fileName: file.name,
        mimeType,
        byteSize: file.size,
      }),
    });

    await putFileWithProgress(
      presignRes.data.uploadUrl,
      file,
      presignRes.data.requiredHeaders,
      onProgress,
    );

    return apiFetch<{ success: boolean; data: UploadedDoctorVideo }>(
      `/doctor/videos/file/${presignRes.data.id}/confirm`,
      { method: "POST" },
    );
  } catch {
    // Fallback to direct backend upload if presigned upload is unavailable (e.g. local storage or bucket CORS)
    return uploadDoctorVideoDirect(file, mimeType, doctorId, onProgress);
  }
}

// ─── Dashboard ──────────────────────────────────────────────────
export interface DashboardSummaryResponse {
  success: boolean;
  data: {
    totalPatients: number;
    activePatients: number;
    criticalAlerts: number;
    highRiskPatients: number;
    recoveredPatients: number;
  };
}

export async function getDashboardSummary(): Promise<DashboardSummaryResponse> {
  return apiFetch("/dashboard/summaryCard");
}

export interface PaginatedPatientsResponse {
  success: boolean;
  data: {
    patients: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

export type HighRiskPatientsResponse = PaginatedPatientsResponse;
export type RecoveredPatientsResponse = PaginatedPatientsResponse;

export async function getHighRiskPatients(page = 1, limit = 10): Promise<HighRiskPatientsResponse> {
  return apiFetch(`/patient/high-risk?page=${page}&limit=${limit}`);
}

export async function getRecoveredPatients(page = 1, limit = 10): Promise<RecoveredPatientsResponse> {
  return apiFetch(`/patient/recovered?page=${page}&limit=${limit}`);
}

export interface DashboardChartsResponse {
  success: boolean;
  data: {
    activeConditions: {
      stable: number;
      critical: number;
      recovered: number;
    };
    medicationAdherence: {
      taken: number;
      missed: number;
      complianceRate: number;
    };
    topDiseases: {
      disease: string;
      count: number;
    }[];
    followUpStatuses: {
      status: string;
      count: number;
    }[];
    recoveryTrend: {
      date: string;
      averageRecovery: number;
    }[];
  };
}

export async function getDashboardCharts(): Promise<DashboardChartsResponse> {
  return apiFetch("/dashboard/charts");
}

// ─── AI Patient-Population Overview ─────────────────────────────
export type PopulationStatus =
  | "CRITICAL"
  | "NEEDS_ATTENTION"
  | "STABLE"
  | "HEALTHY"
  | "UNKNOWN";

export interface HospitalOverviewAction {
  priority: "URGENT" | "IMPORTANT" | "ROUTINE";
  action: string;
}

export interface HospitalOverview {
  status: PopulationStatus;
  headline: string;
  keyInsights: string[];
  concerns: string[];
  recommendedActions: HospitalOverviewAction[];
  summaryMarkdown: string;
  stats: {
    totalPatients: number;
    activePatients: number;
    criticalAlerts: number;
    highRiskPatients: number;
  };
}

// AI-generated operational summary of the hospital's whole patient population.
// Backend route: GET /dashboard/ai-overview — requires a hospital token. Slow
// (calls the LLM), so callers should cache the result.
export async function getHospitalAiOverview(): Promise<{ success: boolean; data: HospitalOverview }> {
  return apiFetch("/dashboard/ai-overview");
}

// ─── Condition Chat ────────────────────────────────────────────
export type ChatSenderRole = "PATIENT" | "HOSPITAL";

export interface ChatAttachment {
  id: string;
  fileName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  byteSize: number;
  downloadUrlEndpoint: string;
}

export interface ChatMessage {
  id: number;
  senderRole: ChatSenderRole;
  senderId: number;
  clientMessageId: string;
  text: string | null;
  attachment: ChatAttachment | null;
  createdAt: string;
  readAt: string | null;
}

export interface ChatThread {
  id: number;
  conditionId: number;
  condition: {
    id: number;
    HospitalPatientId: string | null;
    startDate: string;
    endDate: string | null;
    status: string;
    patient: { id: number; name: string; mobileNumber: string };
    hospital: { id: number; name: string };
    disease: { id: number; name: string };
  };
  writable: boolean;
  unreadCount: number;
  lastActivityAt: string;
  lastMessage: ChatMessage | null;
}

export interface ChatThreadsPage {
  threads: ChatThread[];
  nextCursor: number | null;
}

export interface ChatMessagesPage {
  messages: ChatMessage[];
  nextCursor: number | null;
}

export async function getChatThreads(cursor?: number, limit = 20) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", String(cursor));
  return apiFetch<{ success: boolean; data: ChatThreadsPage }>(`/chat/threads?${query}`);
}

export async function getChatMessages(
  conditionId: number,
  before?: number,
  limit = 50,
) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (before) query.set("before", String(before));
  return apiFetch<{ success: boolean; data: ChatMessagesPage }>(
    `/chat/threads/${conditionId}/messages?${query}`,
  );
}

export async function getChatSocketToken() {
  return apiFetch<{
    success: boolean;
    data: { token: string; expiresInSeconds: number };
  }>("/chat/socket-token");
}

export async function createChatAttachmentUpload(
  conditionId: number,
  file: File,
) {
  return apiFetch<{
    success: boolean;
    data: {
      attachmentId: string;
      uploadUrl: string;
      expiresAt: string;
      expiresInSeconds: number;
      requiredHeaders: Record<string, string>;
    };
  }>(`/chat/threads/${conditionId}/attachments/presign`, {
    method: "POST",
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      byteSize: file.size,
    }),
  });
}

export function putChatAttachment(
  uploadUrl: string,
  file: File,
  requiredHeaders: Record<string, string>,
  onProgress?: (percentage: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", uploadUrl);
    Object.entries(requiredHeaders).forEach(([name, value]) =>
      request.setRequestHeader(name, value),
    );
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`Attachment upload failed (${request.status})`));
    };
    request.onerror = () => reject(new Error("Attachment upload failed"));
    request.send(file);
  });
}

export async function sendChatMessage(
  conditionId: number,
  data: { clientMessageId: string; text?: string; attachmentId?: string },
) {
  return apiFetch<{ success: boolean; data: ChatMessage }>(
    `/chat/threads/${conditionId}/messages`,
    { method: "POST", body: JSON.stringify(data) },
  );
}

export async function markChatRead(conditionId: number, messageId: number) {
  return apiFetch(`/chat/threads/${conditionId}/read`, {
    method: "POST",
    body: JSON.stringify({ messageId }),
  });
}

export async function getChatAttachmentUrl(attachmentId: string) {
  return apiFetch<{
    success: boolean;
    data: { downloadUrl: string; expiresInSeconds: number };
  }>(`/chat/attachments/${attachmentId}/download-url`);
}

// ─── Blog (public read) ────────────────────────────────────────
export interface BlogDoctorSummary {
  id: number;
  name: string;
  username: string;
  yoe: number;
  about: string | null;
  profileImage?: string | null;
  education: DoctorEducation[];
  gender: DoctorGender;
  specialization: {
    id: number;
    name: string;
  };
}

export interface BlogHospitalSummary {
  id: number;
  name: string;
  logoUrl?: string | null;
  address: string;
  helplineNumber: string;
}

export type DiseaseType = "CHRONIC" | "ACUTE";

export interface BlogDiseaseSummary {
  id: number;
  name: string;
  type: DiseaseType;
  description: string | null;
}

export interface BlogDiseaseFacet extends BlogDiseaseSummary {
  postCount: number;
}

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
  images: string[];
  published: boolean;
  publishedAt: string | null;
  doctorId: number | null;
  hospitalId: number | null;
  diseaseId: number | null;
  doctor: BlogDoctorSummary | null;
  hospital: BlogHospitalSummary | null;
  disease: BlogDiseaseSummary | null;
  authorRole: "ADMIN" | "HOSPITAL" | "DOCTOR";
  authorId: number;
  readingTimeMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BlogListResponse {
  blogs: BlogPost[];
  pagination: BlogPagination;
}

export async function getBlogPosts(params?: {
  page?: number;
  limit?: number;
  search?: string;
  doctorId?: number;
  hospitalId?: number;
  diseaseId?: number;
  diseaseType?: DiseaseType;
}) {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.search) query.set("search", params.search);
  if (params?.doctorId) query.set("doctorId", String(params.doctorId));
  if (params?.hospitalId) query.set("hospitalId", String(params.hospitalId));
  if (params?.diseaseId) query.set("diseaseId", String(params.diseaseId));
  if (params?.diseaseType) query.set("diseaseType", params.diseaseType);
  const qs = query.toString();
  return apiFetch<{ success: boolean; data: BlogListResponse }>(
    `/blog${qs ? `?${qs}` : ""}`,
  );
}

export async function getBlogDiseases() {
  return apiFetch<{ success: boolean; data: BlogDiseaseFacet[] }>(
    "/blog/diseases",
  );
}

export async function getBlogPost(idOrSlug: string | number) {
  return apiFetch<{ success: boolean; data: BlogPost }>(
    `/blog/${encodeURIComponent(String(idOrSlug))}`,
  );
}

// ─── Discover (RAG Search) ──────────────────────────────────────
export type DiscoverSearchType = "ALL" | "HOSPITALS" | "DOCTORS";

export interface DiscoverTreatedCondition {
  name: string;
  type: DiseaseType;
  curedCount: number;
  totalCount: number;
}

export interface DiscoverMatchedBlog {
  id: number;
  slug: string;
  title: string;
  summary: string;
  similarity: number;
  disease: {
    id: number;
    name: string;
    type: DiseaseType;
  } | null;
  doctor: {
    id: number;
    name: string;
    username: string;
  } | null;
  hospital: {
    id: number;
    name: string;
    userId: string;
  } | null;
}

export interface DiscoverHospitalItem {
  id: number;
  name: string;
  userId: string;
  address: string;
  helplineNumber: string;
  logoUrl: string | null;
  facilities: string[];
  similarity: number;
  curedConditions: DiscoverTreatedCondition[];
  matchedBlogs: DiscoverMatchedBlog[];
  reason: string;
  matchedConditions: string[];
}

export interface DiscoverDoctorItem {
  id: number;
  name: string;
  username: string;
  yoe: number;
  profileImage: string | null;
  consultationFee: number | null;
  languages: string[];
  specialization: {
    id: number;
    name: string;
  };
  hospitals: Array<{
    id: number;
    name: string;
    userId: string;
    address: string;
    helplineNumber: string;
    logoUrl: string | null;
    facilities: string[];
  }>;
  similarity: number;
  curedConditions: DiscoverTreatedCondition[];
  matchedBlogs: DiscoverMatchedBlog[];
  reason: string;
  matchedConditions: string[];
}

export interface DiscoverSearchData {
  query: string;
  type: DiscoverSearchType;
  city: string | null;
  isOffTopic: boolean;
  isUrgent: boolean;
  emergencyGuidance: string | null;
  usedAi: boolean;
  summary: string;
  recommendedHospitals: DiscoverHospitalItem[];
  recommendedDoctors: DiscoverDoctorItem[];
  matchedStories: DiscoverMatchedBlog[];
  suggestedFollowUps: string[];
  disclaimer: string;
}

export async function searchDiscover(payload: {
  query: string;
  type?: DiscoverSearchType;
  city?: string;
}) {
  return apiFetch<{ success: boolean; data: DiscoverSearchData }>(
    "/discover/search",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// ─── Discover (streaming) ──────────────────────────────────────

export type DiscoverStreamHandlers = {
  onSummaryDelta?: (delta: string) => void;
  onCards?: (data: DiscoverSearchData) => void;
  onDone?: () => void;
};

/**
 * Streams POST /discover/search/stream (SSE over fetch — EventSource only
 * supports GET). The backend emits `summary` deltas first, then one `cards`
 * payload with the grounded results, then `done`.
 *
 * The endpoint streams prose progressively but never sends HTTP error codes
 * mid-stream — failures arrive as a terminal `error` event.
 */
export async function searchDiscoverStream(
  payload: { query: string; type?: DiscoverSearchType; city?: string },
  handlers: DiscoverStreamHandlers,
  signal?: AbortSignal,
): Promise<DiscoverSearchData | null> {
  const res = await fetch(`${API_BASE}/discover/search/stream`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const json = await res.json().catch(() => null);
    const firstZodError = Array.isArray(json?.errors)
      ? json.errors[0]?.message
      : undefined;
    throw new Error(
      json?.message || firstZodError || json?.error || `Request failed (${res.status})`,
    );
  }

  if (!res.body) {
    throw new Error("Streaming is not supported by this browser");
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let cards: DiscoverSearchData | null = null;
  let streamError: string | null = null;

  const handleEvent = (rawEvent: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of rawEvent.split("\n")) {
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;

    let payloadData: any;
    try {
      payloadData = JSON.parse(dataLines.join("\n"));
    } catch {
      return;
    }

    if (event === "summary" && typeof payloadData?.delta === "string") {
      handlers.onSummaryDelta?.(payloadData.delta);
    } else if (event === "cards") {
      cards = payloadData as DiscoverSearchData;
      handlers.onCards?.(cards);
    } else if (event === "done") {
      handlers.onDone?.();
    } else if (event === "error") {
      streamError =
        typeof payloadData?.message === "string"
          ? payloadData.message
          : "Search failed unexpectedly";
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        handleEvent(rawEvent);
        boundary = buffer.indexOf("\n\n");
      }
    }
    if (buffer.trim()) {
      handleEvent(buffer);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }
    throw error;
  } finally {
    reader.cancel().catch(() => {});
  }

  if (streamError) {
    throw new Error(streamError);
  }

  return cards;
}


