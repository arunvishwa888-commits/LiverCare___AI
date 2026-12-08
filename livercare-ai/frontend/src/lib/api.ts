import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      !error.config?.url?.includes("/auth/login") &&
      !error.config?.url?.includes("/auth/register")
    ) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ---- Types ----

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: string;
  qualification?: string;
  medical_registration_id?: string;
  is_active: boolean;
  created_at: string;
}

export interface PatientProfile {
  id?: string;
  user_id?: string;
  name: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  bmi?: number;
  blood_group?: string;
  occupation?: string;
  preferred_language: string;
  emergency_contact?: string;

  existing_liver_disease: boolean;
  disease_type?: string;
  diagnosis_date?: string;
  diabetes_status?: string;
  bp_history?: string;
  cholesterol_history?: string;
  family_history?: string;
  previous_surgeries?: string;
  current_medications?: string;
  allergies?: string;
  other_conditions?: string;
  doctor_restrictions?: string;

  alcohol_consumption: string;
  smoking_status: string;
  water_intake_l: number;
  sleep_hours: number;
  sleep_quality: string;
  daily_activity_level: string;
  exercise_frequency: string;
  stress_level: string;
  sedentary_hours: number;

  diet_type: string;
  cuisine_preference?: string;
  food_allergies?: string;
  food_dislikes?: string;
  typical_breakfast?: string;
  typical_lunch?: string;
  typical_dinner?: string;
  snack_habits?: string;
  sugary_drink_frequency: string;
  fried_food_frequency: string;
  budget_preference: string;

  fitness_level: string;
  gym_access: boolean;
  home_workout_only: boolean;
  available_minutes_per_day: number;
  home_equipment?: string;
  exercise_limitations?: string;

  created_at?: string;
  updated_at?: string;
}

export interface LabValueItem {
  value: number | string;
  unit: string;
  confidence: number;
  flagged: boolean;
}

export interface OCRExtractionResult {
  extracted_values: Record<string, LabValueItem>;
  raw_text: string;
  overall_confidence: number;
  flagged_parameters: string[];
}

export interface LabReportResponse {
  id: string;
  patient_id: string;
  report_type: string;
  report_date: string;
  source_file_url?: string;
  original_filename?: string;
  extracted_values: Record<string, LabValueItem>;
  extraction_confidence: number;
  notes?: string;
  created_at: string;
}

export interface LabTrendItem {
  parameter: string;
  previous_value?: number;
  current_value?: number;
  unit: string;
  direction: "increased" | "decreased" | "unchanged";
  delta?: number;
  previous_date?: string;
  current_date?: string;
}

export interface LabTimelineResponse {
  reports: LabReportResponse[];
  trends: LabTrendItem[];
}

export interface ScoreDetail {
  score: number;
  factors: string[];
}

export interface HealthScoresResponse {
  liver_health: ScoreDetail;
  lifestyle: ScoreDetail;
  nutrition: ScoreDetail;
  exercise: ScoreDetail;
  hydration: ScoreDetail;
  sleep: ScoreDetail;
  medication_adherence: ScoreDetail;
  lab_trend: ScoreDetail;
  overall_progress: ScoreDetail;
}

export interface FactorItem {
  feature: string;
  importance: number;
  value: number;
}

export interface RiskPredictionResponse {
  prediction: "Low" | "Moderate" | "Elevated";
  confidence: number;
  probabilities: Record<string, number>;
  top_factors: FactorItem[];
  explanation: string;
  disclaimer: string;
}

export interface FullHealthProfileResponse {
  scores: HealthScoresResponse;
  risk: RiskPredictionResponse;
}

// Nutrition Types
export interface FoodItem {
  name: string;
  portion: string;
  calories: number;
  macros: Record<string, number>;
  liver_benefits?: string;
}

export interface FoodLogEntry {
  id?: string;
  patient_id?: string;
  timestamp?: string;
  meal_type: string;
  input_method: string;
  food_items: FoodItem[];
  estimated_calories: number;
  estimated_macros: Record<string, number>;
  image_url?: string;
  confidence: number;
  notes?: string;
  created_at?: string;
}

export interface MealSuggestion {
  meal_slot: string;
  time_window: string;
  dish_name: string;
  serving: string;
  calories: number;
  macros: Record<string, number>;
  why_suggested: string;
  image_url?: string;
  spoken_explanation?: Record<string, string>;
}

export interface MealPlanResponse {
  diet_type: string;
  cuisine_preference: string;
  daily_target_calories: number;
  daily_totals: {
    calories: number;
    carbs_g: number;
    protein_g: number;
    fat_g: number;
    fiber_g: number;
  };
  meals: MealSuggestion[];
  hydration_target_liters: number;
  clinical_rationale: string;
}

export interface MealAlternativeItem {
  dish_name: string;
  serving: string;
  calories: number;
  macros: Record<string, number>;
  liver_benefits: string;
  image_url?: string;
  spoken_explanation?: Record<string, string>;
  substitution_reason: Record<string, string>;
  nutritional_comparison: {
    calorie_delta: number;
    protein_delta: number;
    fiber_delta: number;
    summary: string;
  };
}

export interface MealAlternativesResponse {
  meal_slot: string;
  current_dish: string;
  patient_constraints_applied: {
    diet_type: string;
    food_allergies: string;
    food_dislikes: string[];
    doctor_restrictions: string;
  };
  alternatives: MealAlternativeItem[];
}

export interface ReplaceMealRequest {
  meal_slot: string;
  replaced_dish: string;
  replacement_dish: string;
  log_to_diary?: boolean;
}

export interface ReplaceMealResponse {
  success: boolean;
  message: string;
  meal_slot: string;
  new_meal: MealSuggestion;
  updated_daily_totals: {
    calories: number;
    carbs_g: number;
    protein_g: number;
    fat_g: number;
    fiber_g: number;
  };
  diary_entry_id?: string;
}

export interface FoodPhotoRecognition {
  detected_dish: string;
  confidence: number;
  confidence_level: string;
  calorie_range: { min: number; max: number; estimated_mid: number };
  macros: Record<string, number>;
  portion_estimate: string;
  liver_benefits: string;
  disclaimer: string;
}

// Workout Types
export interface Exercise {
  name: string;
  reps_or_time: string;
  category: string;
  image_url?: string;
  spoken_explanation?: Record<string, string>;
  instructions?: Record<string, string>;
  why_included?: Record<string, string>;
}

export interface DayWorkout {
  day: string;
  focus: string;
  duration_mins: number;
  intensity: string;
  sections: { warmup: string; main: string; cooldown: string };
  exercises: Exercise[];
}

export interface WorkoutPlan {
  fitness_level: string;
  modality: string;
  available_minutes_per_day: number;
  safety_notes: string;
  explanation: string;
  weekly_schedule: Record<string, DayWorkout>;
}

export interface WorkoutLogItem {
  id?: string;
  date: string;
  day_of_week: string;
  exercise_name: string;
  category: string;
  duration_minutes: number;
  sets: number;
  reps: number;
  completed: boolean;
  perceived_exertion: number;
  notes?: string;
  created_at?: string;
}

export interface RoutineTimelineItem {
  time: string;
  type: string;
  title: string;
  description: string;
  icon: string;
  completed: boolean;
}

export interface DailyRoutine {
  date_today: string;
  hydration_target_liters: number;
  sleep_target_hours: number;
  timeline: RoutineTimelineItem[];
}

// Gamification Types
export interface PlateComponents {
  vegetables: string[];
  protein: string[];
  grains: string[];
  healthy_fats: string[];
  fruit: string[];
  hydration: string;
}

export interface BadgeItem {
  badge_id: string;
  badge_name: string;
  badge_icon: string;
  description: string;
  category: string;
  is_unlocked: boolean;
  earned_at?: string;
}

export interface PlateScoreResult {
  meal_score: number;
  grade: string;
  xp_earned: number;
  strengths: string[];
  improvements: string[];
  nutrition_breakdown: {
    estimated_calories: number;
    estimated_fiber_g: number;
    carbs_pct: number;
    protein_pct: number;
    fat_pct: number;
  };
  new_badges_unlocked: BadgeItem[];
  total_xp: number;
  level: number;
  title: string;
  progress_percent: number;
}

export interface QuizScoreResult {
  xp_earned: number;
  total_xp: number;
  level: number;
  title: string;
  progress_percent: number;
  new_badges_unlocked: BadgeItem[];
  daily_cap_reached: boolean;
  message: string;
}

export interface GroceryCartResult {
  cart_score: number;
  grade: string;
  xp_earned: number;
  feedback: string[];
  total_xp: number;
  level: number;
  title: string;
  progress_percent: number;
  daily_cap_reached: boolean;
  message: string;
}

export interface Match3Result {
  score: number;
  matches_cleared: number;
  xp_earned: number;
  total_xp: number;
  level: number;
  title: string;
  progress_percent: number;
  daily_cap_reached: boolean;
  message: string;
}

export interface GamificationStatus {
  total_xp: number;
  level: number;
  title: string;
  progress_percent: number;
  xp_to_next_level: number;
  badges_unlocked_count: number;
  total_badges_count: number;
  earned_badges: BadgeItem[];
  available_badges: BadgeItem[];
}

// Voice AI Types
export interface VoiceItem {
  id: string;
  name: string;
  gender: string;
  accent: string;
  recommended: boolean;
}

export interface VoiceLanguageInfo {
  code: string;
  locale: string;
  name: string;
  native_name: string;
  icon: string;
  tts_voice: string;
  sample_prompts: string[];
  available_voices?: VoiceItem[];
}

export interface VoiceCommandResponse {
  intent: string;
  transcribed_text: string;
  answer_text: string;
  language: string;
  action_type: string;
  action_data?: any;
  disclaimer: string;
  audio_url?: string;
}

// RAG Assistant Types
export interface CitationItem {
  source: string;
  title: string;
  year: string;
  evidence_level: string;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
  sources?: string[];
  confidence?: number;
  context_used?: Record<string, any>;
  suggested_followups?: string[];
  disclaimer?: string;
  created_at: string;
}

export interface ChatQueryResponse {
  user_message: string;
  assistant_message: string;
  citations: CitationItem[];
  sources: string[];
  confidence: number;
  evidence_level: string;
  context_used: Record<string, any>;
  suggested_followups: string[];
  disclaimer: string;
  created_at: string;
}

// ---- API Helpers ----

export const authAPI = {
  register: async (data: {
    email: string;
    password: string;
    full_name: string;
  }): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>("/api/auth/register", data);
    return res.data;
  },

  login: async (data: {
    email: string;
    password: string;
  }): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>("/api/auth/login", data);
    return res.data;
  },

  getMe: async (): Promise<UserResponse> => {
    const res = await api.get<UserResponse>("/api/auth/me");
    return res.data;
  },
};

export const patientAPI = {
  getProfile: async (): Promise<PatientProfile> => {
    const res = await api.get<PatientProfile>("/api/patients/me");
    return res.data;
  },

  createProfile: async (data: PatientProfile): Promise<PatientProfile> => {
    const res = await api.post<PatientProfile>("/api/patients", data);
    return res.data;
  },

  updateProfile: async (
    data: Partial<PatientProfile>
  ): Promise<PatientProfile> => {
    const res = await api.put<PatientProfile>("/api/patients/me", data);
    return res.data;
  },
};

export const labAPI = {
  uploadAndExtract: async (
    file: File,
    reportType: string = "blood"
  ): Promise<OCRExtractionResult> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("report_type", reportType);

    const res = await api.post<OCRExtractionResult>(
      "/api/labs/upload",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return res.data;
  },

  saveReport: async (params: {
    file?: File | null;
    reportType: string;
    reportDate?: string;
    extractedValues: Record<string, LabValueItem>;
    notes?: string;
  }): Promise<LabReportResponse> => {
    const formData = new FormData();
    if (params.file) formData.append("file", params.file);
    formData.append("report_type", params.reportType);
    if (params.reportDate) formData.append("report_date", params.reportDate);
    formData.append(
      "extracted_values_json",
      JSON.stringify(params.extractedValues)
    );
    if (params.notes) formData.append("notes", params.notes);

    const res = await api.post<LabReportResponse>("/api/labs/save", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  getHistory: async (): Promise<LabTimelineResponse> => {
    const res = await api.get<LabTimelineResponse>("/api/labs/history");
    return res.data;
  },

  getReport: async (reportId: string): Promise<LabReportResponse> => {
    const res = await api.get<LabReportResponse>(`/api/labs/${reportId}`);
    return res.data;
  },
};

export const aiAPI = {
  getHealthScores: async (): Promise<HealthScoresResponse> => {
    const res = await api.get<HealthScoresResponse>("/api/ai/health-profile");
    return res.data;
  },

  getRiskIndicator: async (): Promise<RiskPredictionResponse> => {
    const res = await api.get<RiskPredictionResponse>("/api/ai/risk-indicator");
    return res.data;
  },

  getOverview: async (): Promise<FullHealthProfileResponse> => {
    const res = await api.get<FullHealthProfileResponse>("/api/ai/overview");
    return res.data;
  },
};

export const nutritionAPI = {
  lookup: async (query: string, portion: number = 1.0) => {
    const res = await api.get("/api/nutrition/lookup", {
      params: { query, portion },
    });
    return res.data;
  },

  recognizePhoto: async (file: File): Promise<FoodPhotoRecognition> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post<FoodPhotoRecognition>(
      "/api/nutrition/recognize-photo",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return res.data;
  },

  getMealPlan: async (): Promise<MealPlanResponse> => {
    const res = await api.get<MealPlanResponse>("/api/nutrition/meal-plan");
    return res.data;
  },

  logFood: async (data: Partial<FoodLogEntry>): Promise<FoodLogEntry> => {
    const res = await api.post<FoodLogEntry>("/api/nutrition/log", data);
    return res.data;
  },

  getTodayLogs: async (): Promise<FoodLogEntry[]> => {
    const res = await api.get<FoodLogEntry[]>("/api/nutrition/logs/today");
    return res.data;
  },

  getAlternatives: async (
    mealSlot: string,
    currentDish: string
  ): Promise<MealAlternativesResponse> => {
    const res = await api.get<MealAlternativesResponse>(
      "/api/nutrition/meal-plan/alternatives",
      {
        params: { meal_slot: mealSlot, current_dish: currentDish },
      }
    );
    return res.data;
  },

  replaceMeal: async (
    data: ReplaceMealRequest
  ): Promise<ReplaceMealResponse> => {
    const res = await api.post<ReplaceMealResponse>(
      "/api/nutrition/meal-plan/replace",
      data
    );
    return res.data;
  },
};

export const workoutAPI = {
  getPlan: async (modality?: string): Promise<WorkoutPlan> => {
    const res = await api.get<WorkoutPlan>("/api/workouts/plan", {
      params: modality ? { modality } : undefined,
    });
    return res.data;
  },

  getDailyRoutine: async (): Promise<DailyRoutine> => {
    const res = await api.get<DailyRoutine>("/api/workouts/daily-routine");
    return res.data;
  },

  logExercise: async (
    data: Partial<WorkoutLogItem>
  ): Promise<WorkoutLogItem> => {
    const res = await api.post<WorkoutLogItem>("/api/workouts/log", data);
    return res.data;
  },

  getLogs: async (): Promise<WorkoutLogItem[]> => {
    const res = await api.get<WorkoutLogItem[]>("/api/workouts/logs");
    return res.data;
  },
};

export const gamificationAPI = {
  getStatus: async (): Promise<GamificationStatus> => {
    const res = await api.get<GamificationStatus>("/api/gamification/status");
    return res.data;
  },

  scorePlate: async (
    components: PlateComponents
  ): Promise<PlateScoreResult> => {
    const res = await api.post<PlateScoreResult>(
      "/api/gamification/plate-builder/score",
      components
    );
    return res.data;
  },

  scoreQuiz: async (
    score: number,
    totalQuestions: number = 5
  ): Promise<QuizScoreResult> => {
    const res = await api.post<QuizScoreResult>(
      "/api/gamification/quiz/score",
      {
        score,
        total_questions: totalQuestions,
      }
    );
    return res.data;
  },

  scoreGroceryCart: async (
    selectedIds: string[]
  ): Promise<GroceryCartResult> => {
    const res = await api.post<GroceryCartResult>(
      "/api/gamification/grocery/score",
      {
        selected_ids: selectedIds,
      }
    );
    return res.data;
  },

  scoreMatch3: async (
    score: number,
    matchesCleared: number,
    movesLeft: number
  ): Promise<Match3Result> => {
    const res = await api.post<Match3Result>(
      "/api/gamification/match3/score",
      {
        score,
        matches_cleared: matchesCleared,
        moves_left: movesLeft,
      }
    );
    return res.data;
  },
};

export const voiceAPI = {
  getLanguages: async (): Promise<VoiceLanguageInfo[]> => {
    const res = await api.get<VoiceLanguageInfo[]>("/api/voice/languages");
    return res.data;
  },

  getConfig: async (): Promise<any> => {
    const res = await api.get("/api/voice/config");
    return res.data;
  },

  getTTSAudioUrl: (
    text: string,
    language: string = "en",
    voice?: string,
    rate?: string,
    pitch?: string
  ): string => {
    const params = new URLSearchParams({
      text,
      language,
    });
    if (voice) params.append("voice", voice);
    if (rate) params.append("rate", rate);
    if (pitch) params.append("pitch", pitch);
    if (typeof window !== "undefined") {
      // Use same-origin path in the browser to eliminate CORS and cross-port restrictions
      return `/api/voice/tts?${params.toString()}`;
    }
    const baseUrl = process.env.INTERNAL_API_URL || "http://localhost:8000";
    return `${baseUrl}/api/voice/tts?${params.toString()}`;
  },

  sendCommand: async (
    transcript: string,
    language: string
  ): Promise<VoiceCommandResponse> => {
    const res = await api.post<VoiceCommandResponse>("/api/voice/command", {
      transcript,
      language,
    });
    return res.data;
  },
};

export const chatAPI = {
  getTopics: async (): Promise<string[]> => {
    const res = await api.get<string[]>("/api/chat/suggested-topics");
    return res.data;
  },

  getHistory: async (
    conversationId: string = "default"
  ): Promise<ChatMessageItem[]> => {
    const res = await api.get<ChatMessageItem[]>("/api/chat/history", {
      params: { conversation_id: conversationId },
    });
    return res.data;
  },

  ask: async (
    message: string,
    conversationId: string = "default",
    language: string = "en"
  ): Promise<ChatQueryResponse> => {
    const res = await api.post<ChatQueryResponse>("/api/chat/ask", {
      message,
      conversation_id: conversationId,
      language,
    });
    return res.data;
  },

  clearHistory: async (
    conversationId: string = "default"
  ): Promise<void> => {
    await api.delete("/api/chat/history", {
      params: { conversation_id: conversationId },
    });
  },
};

export const clinicalAPI = {
  getPredictiveForecast: async () => {
    const res = await api.get("/api/clinical/predictive-forecast");
    return res.data;
  },

  getDoctorView: async () => {
    const res = await api.get("/api/clinical/doctor-view");
    return res.data;
  },

  getCaregiverView: async () => {
    const res = await api.get("/api/clinical/caregiver-view");
    return res.data;
  },

  getReport: async () => {
    const res = await api.get("/api/clinical/report");
    return res.data;
  },
};

// ---- Stage & Care Level Types & API ----

export interface StageAssessment {
  id: string;
  patient_id: string;
  assessment_date: string;
  disease_state: string;
  steatosis_status: string;
  fibrosis_risk: string;
  confirmed_fibrosis_stage: string | null;
  fib4_score: number | null;
  apri_score: number | null;
  care_level: number;
  care_level_title: string;
  care_level_badge: string;
  previous_care_level: number | null;
  stage_changed: boolean;
  plan_update_required: boolean;
  assessment_confidence: number;
  assessment_confidence_pct: number;
  assessment_limitations: string;
  clinical_review_required: boolean;
  clinical_review_status: string;
  contributing_factors: string[];
  care_level_summary: string;
  created_at: string;
}

export interface StageScoresResponse {
  patient_id: string;
  age: number;
  ast: number | null;
  alt: number | null;
  platelet_count: number | null;
  fib4_score: number | null;
  fib4_risk: string;
  fib4_interpretation: { risk: string; clinical_significance: string; recommendation: string } | null;
  apri_score: number | null;
  apri_risk: string;
  apri_interpretation: { risk: string; clinical_significance: string; recommendation: string } | null;
  ast_alt_ratio: number | null;
  lab_date: string | null;
}

export interface StageHistoryItem {
  id: string;
  assessment_date: string;
  care_level: number;
  care_level_title: string;
  previous_care_level: number | null;
  transition_type: "initial" | "improved" | "increased" | "maintained";
  transition_title: string;
  disease_state: string;
  steatosis_status: string;
  fibrosis_risk: string;
  fib4_score: number | null;
  apri_score: number | null;
  clinical_review_required: boolean;
  main_reason: string;
  factors_summary: string[];
}

export interface StageHistoryResponse {
  patient_id: string;
  history: StageHistoryItem[];
}

export interface ReassessResponse {
  assessment: StageAssessment;
  stage_changed: boolean;
  plan_update_required: boolean;
  diet_updated: boolean;
  workout_updated: boolean;
  message: string;
}

export const stageAPI = {
  assess: async (patientId: string): Promise<StageAssessment> => {
    const res = await api.post<StageAssessment>(`/api/stage/assess/${patientId}`);
    return res.data;
  },
  getCurrent: async (patientId: string): Promise<StageAssessment> => {
    const res = await api.get<StageAssessment>(`/api/stage/current/${patientId}`);
    return res.data;
  },
  getHistory: async (patientId: string): Promise<StageHistoryResponse> => {
    const res = await api.get<StageHistoryResponse>(`/api/stage/history/${patientId}`);
    return res.data;
  },
  getScores: async (patientId: string): Promise<StageScoresResponse> => {
    const res = await api.get<StageScoresResponse>(`/api/stage/scores/${patientId}`);
    return res.data;
  },
  reassess: async (patientId: string): Promise<ReassessResponse> => {
    const res = await api.post<ReassessResponse>(`/api/stage/reassess/${patientId}`);
    return res.data;
  },
};

// ---- Prescription & Doctor Portal Types & API ----

export interface PrescriptionItem {
  id: string;
  prescription_id: string;
  medicine_id?: string;
  drug_name: string;
  generic_name?: string;
  route?: string;
  form?: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  timing: string;
  meal_timing?: string;
  standardized_instructions?: string[];
  instructions: string;
  created_at: string;
}

export interface PrescriptionAuditLog {
  id: string;
  action: string;
  performed_by_name: string;
  performed_by_role: string;
  previous_status?: string | null;
  new_status?: string | null;
  notes?: string | null;
  timestamp: string;
}

export interface SafetyCheckItem {
  type: string;
  severity: "GREEN" | "AMBER" | "RED";
  drug_name?: string;
  title: string;
  message: string;
  recommendation?: string;
}

export interface SafetyCheckReport {
  overall_level: "GREEN" | "AMBER" | "RED";
  can_proceed_without_override: boolean;
  requires_override: boolean;
  red_count: number;
  amber_count: number;
  summary: string;
  checks: SafetyCheckItem[];
  evaluated_at: string;
}

export interface StandardizedInstructionsCatalog {
  meal_timing: string[];
  administration: string[];
  lifestyle_precautions: string[];
  monitoring_safety: string[];
}

export interface Prescription {
  id: string;
  prescription_id: string;
  patient_id: string;
  doctor_id: string;
  issued_date: string;
  issued_time: string;
  notes: string;
  status: "draft" | "active" | "completed" | "discontinued" | "cancelled" | "expired";
  safety_override_acknowledged?: boolean;
  safety_override_reason?: string;
  safety_check_results?: SafetyCheckReport;
  signed_at?: string;
  created_at: string;
  updated_at: string;
  doctor?: {
    id: string;
    full_name: string;
    qualification?: string;
    medical_registration_id?: string;
    email: string;
  };
  patient?: {
    id: string;
    name: string;
    age: number;
    gender: string;
    blood_group?: string;
  };
  items: PrescriptionItem[];
  audit_logs: PrescriptionAuditLog[];
}

export interface DoctorPatientSummary {
  id: string;
  name: string;
  age: number;
  gender: string;
  bmi?: number | null;
  blood_group?: string;
  disease_type?: string;
  current_medications?: string;
  allergies?: string;
  food_allergies?: string;
  care_level?: number | null;
  care_level_title?: string | null;
  fibrosis_stage?: string | null;
  fibrosis_risk?: string | null;
  active_prescriptions_count: number;
  adherence_rate?: number;
  last_visit_date?: string | null;
}

export interface DoseLogPayload {
  prescription_item_id: string;
  slot: "morning" | "afternoon" | "night" | string;
  dose_date?: string;
  status?: "taken" | "missed" | "skipped";
  notes?: string;
}

export interface DoseLogResponse {
  id: string;
  patient_id: string;
  prescription_id: string;
  prescription_item_id: string;
  dose_date: string;
  slot: string;
  status: string;
  taken_at: string;
  notes?: string;
  created_at: string;
}

export interface TodayDoseItem {
  prescription_id: string;
  prescription_item_id: string;
  drug_name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
  frequency: string;
  form?: string;
  route?: string;
  meal_timing?: string;
  slot: "morning" | "afternoon" | "night" | string;
  is_scheduled: boolean;
  is_taken: boolean;
  log_id?: string | null;
  taken_at?: string | null;
  instructions?: string;
  standardized_instructions?: string[];
}

export interface PatientAdherenceStats {
  patient_id: string;
  total_doses_scheduled_7d: number;
  total_doses_taken_7d: number;
  adherence_rate_7d: number;
  total_doses_scheduled_30d: number;
  total_doses_taken_30d: number;
  adherence_rate_30d: number;
  current_streak_days: number;
}

export interface DoctorPracticeOverview {
  total_patients: number;
  active_prescriptions: number;
  high_risk_patients_count: number;
  average_adherence_rate: number;
  care_level_distribution: Record<string, number>;
  adherence_distribution: Record<string, number>;
}

export interface DoctorPatientFullChart {
  patient: DoctorPatientSummary;
  demographics: Record<string, any>;
  comorbidities: Record<string, any>;
  stage_assessment?: Record<string, any> | null;
  latest_labs: Record<string, any>;
  biomarker_history: Array<Record<string, any>>;
  active_prescriptions: Prescription[];
  past_prescriptions: Prescription[];
  adherence_stats: PatientAdherenceStats;
  today_doses: TodayDoseItem[];
}

export interface PrescriptionCreatePayload {
  patient_id: string;
  notes?: string;
  status?: "draft" | "active";
  safety_override_acknowledged?: boolean;
  safety_override_reason?: string;
  safety_check_results?: SafetyCheckReport | null;
  items: {
    medicine_id?: string;
    drug_name: string;
    generic_name?: string;
    route?: string;
    form?: string;
    strength: string;
    dosage: string;
    frequency: string;
    duration: string;
    timing: string;
    meal_timing?: string;
    standardized_instructions?: string[];
    instructions?: string;
  }[];
}

export const prescriptionAPI = {
  create: async (payload: PrescriptionCreatePayload): Promise<Prescription> => {
    const res = await api.post<Prescription>("/api/prescriptions/", payload);
    return res.data;
  },
  checkSafety: async (payload: { patient_id: string; items: any[] }): Promise<SafetyCheckReport> => {
    const res = await api.post<SafetyCheckReport>("/api/prescriptions/safety-check", payload);
    return res.data;
  },
  getStandardizedInstructions: async (): Promise<StandardizedInstructionsCatalog> => {
    const res = await api.get<StandardizedInstructionsCatalog>("/api/prescriptions/standardized-instructions");
    return res.data;
  },
  sign: async (
    id: string,
    payload: { override_acknowledged: boolean; override_reason?: string }
  ): Promise<Prescription> => {
    const res = await api.post<Prescription>(`/api/prescriptions/${id}/sign`, payload);
    return res.data;
  },
  getMyPrescriptions: async (): Promise<Prescription[]> => {
    const res = await api.get<Prescription[]>("/api/prescriptions/my");
    return res.data;
  },
  getByPatient: async (patientId: string, status?: string, search?: string): Promise<Prescription[]> => {
    const params: Record<string, string> = {};
    if (status && status !== "all") params.status = status;
    if (search && search.trim()) params.search = search.trim();
    const res = await api.get<Prescription[]>(`/api/prescriptions/patient/${patientId}`, { params });
    return res.data;
  },
  getById: async (id: string): Promise<Prescription> => {
    const res = await api.get<Prescription>(`/api/prescriptions/${id}`);
    return res.data;
  },
  updateStatus: async (
    id: string,
    status: "draft" | "active" | "completed" | "discontinued" | "cancelled" | "expired",
    reason?: string
  ): Promise<Prescription> => {
    const res = await api.post<Prescription>(`/api/prescriptions/${id}/status`, { status, reason });
    return res.data;
  },
  getDoctorPatients: async (): Promise<DoctorPatientSummary[]> => {
    const res = await api.get<DoctorPatientSummary[]>("/api/prescriptions/doctor/patients");
    return res.data;
  },
  getDoctorProfile: async (): Promise<any> => {
    const res = await api.get("/api/prescriptions/doctor/profile");
    return res.data;
  },
  updateDoctorProfile: async (data: any): Promise<any> => {
    const res = await api.put("/api/prescriptions/doctor/profile", data);
    return res.data;
  },
  getPdfUrl: (id: string): string => {
    return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/prescriptions/${id}/pdf`;
  },
  downloadPdf: async (id: string, filename?: string): Promise<void> => {
    const res = await api.get(`/api/prescriptions/${id}/pdf`, {
      responseType: "blob",
    });
    const blob = new Blob([res.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || `Prescription_${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  logDose: async (payload: DoseLogPayload): Promise<DoseLogResponse> => {
    const res = await api.post<DoseLogResponse>("/api/prescriptions/adherence/log", payload);
    return res.data;
  },
  getTodayDoses: async (patientId?: string): Promise<TodayDoseItem[]> => {
    const params: Record<string, string> = {};
    if (patientId) params.patient_id = patientId;
    const res = await api.get<TodayDoseItem[]>("/api/prescriptions/adherence/today", { params });
    return res.data;
  },
  getAdherenceStats: async (patientId?: string): Promise<PatientAdherenceStats> => {
    const params: Record<string, string> = {};
    if (patientId) params.patient_id = patientId;
    const res = await api.get<PatientAdherenceStats>("/api/prescriptions/adherence/stats", { params });
    return res.data;
  },
  getPracticeOverview: async (): Promise<DoctorPracticeOverview> => {
    const res = await api.get<DoctorPracticeOverview>("/api/prescriptions/doctor/practice-overview");
    return res.data;
  },
  getFullChart: async (patientId: string): Promise<DoctorPatientFullChart> => {
    const res = await api.get<DoctorPatientFullChart>(`/api/prescriptions/doctor/patient/${patientId}/full-chart`);
    return res.data;
  },
};

export const adherenceAPI = {
  logDose: prescriptionAPI.logDose,
  getTodayDoses: prescriptionAPI.getTodayDoses,
  getStats: prescriptionAPI.getAdherenceStats,
};

export interface MedicineCategory {
  id: string;
  category_id: string;
  name: string;
  description?: string;
  display_order: number;
  active: boolean;
  medicines_count?: number;
}

export interface Medicine {
  id: string;
  medicine_id: string;
  name: string;
  generic_name: string;
  brand_name?: string;
  category_id?: string;
  category: string;
  therapeutic_class: string;
  indications: string[];
  available_dosages: string[];
  common_frequencies: string[];
  default_duration_options: string[];
  route: string;
  form: string;
  liver_relevance: string;
  requires_lab_monitoring: boolean;
  monitoring_parameters: string[];
  contraindications: string[];
  warnings: string[];
  interaction_groups: string[];
  active: boolean;
  is_development_data: boolean;
  data_notice: string;
  created_at: string;
  updated_at: string;
}

export interface MedicineSummary {
  total_medicines: number;
  categories_count: number;
  masld_specific_count: number;
  requires_monitoring_count: number;
  data_notice: string;
}

export interface MedicineFilterParams {
  q?: string;
  category?: string;
  clinical_context?: string;
  requires_monitoring?: boolean;
}

export const medicineAPI = {
  getCategories: async (): Promise<MedicineCategory[]> => {
    const res = await api.get<MedicineCategory[]>("/api/medicines/categories");
    return res.data;
  },
  list: async (params?: MedicineFilterParams): Promise<Medicine[]> => {
    const res = await api.get<Medicine[]>("/api/medicines/", { params });
    return res.data;
  },
  getSummary: async (): Promise<MedicineSummary> => {
    const res = await api.get<MedicineSummary>("/api/medicines/summary");
    return res.data;
  },
  getById: async (identifier: string): Promise<Medicine> => {
    const res = await api.get<Medicine>(`/api/medicines/${identifier}`);
    return res.data;
  },
};

export default api;
