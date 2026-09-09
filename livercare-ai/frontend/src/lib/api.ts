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
export interface VoiceLanguageInfo {
  code: string;
  locale: string;
  name: string;
  native_name: string;
  icon: string;
  tts_voice: string;
  sample_prompts: string[];
}

export interface VoiceCommandResponse {
  intent: string;
  transcribed_text: string;
  answer_text: string;
  language: string;
  action_type: string;
  action_data?: any;
  disclaimer: string;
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
  confidence?: number;
  context_used?: Record<string, any>;
  suggested_followups?: string[];
  created_at: string;
}

export interface ChatQueryResponse {
  user_message: string;
  assistant_message: string;
  citations: CitationItem[];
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
};

export const workoutAPI = {
  getPlan: async (): Promise<WorkoutPlan> => {
    const res = await api.get<WorkoutPlan>("/api/workouts/plan");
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
    conversationId: string = "default"
  ): Promise<ChatQueryResponse> => {
    const res = await api.post<ChatQueryResponse>("/api/chat/ask", {
      message,
      conversation_id: conversationId,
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

export default api;
