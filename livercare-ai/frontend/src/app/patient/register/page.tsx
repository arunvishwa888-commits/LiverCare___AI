"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { patientAPI, PatientProfile } from "@/lib/api";

const STEPS = [
  "Personal Info",
  "Medical History",
  "Lifestyle Habits",
  "Food Preferences",
  "Fitness Details",
  "Review & Submit",
];

export default function PatientRegistrationWizard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [formData, setFormData] = useState<PatientProfile>({
    name: "",
    age: 30,
    gender: "Male",
    height_cm: 170,
    weight_kg: 70,
    blood_group: "O+",
    occupation: "",
    preferred_language: "English",
    emergency_contact: "",

    existing_liver_disease: false,
    disease_type: "",
    diagnosis_date: "",
    diabetes_status: "None",
    bp_history: "Normal",
    cholesterol_history: "Normal",
    family_history: "",
    previous_surgeries: "",
    current_medications: "",
    allergies: "",
    other_conditions: "",
    doctor_restrictions: "",

    alcohol_consumption: "None",
    smoking_status: "Non-Smoker",
    water_intake_l: 2.5,
    sleep_hours: 7.5,
    sleep_quality: "Good",
    daily_activity_level: "Moderate",
    exercise_frequency: "3-4 times/week",
    stress_level: "Moderate",
    sedentary_hours: 6,

    diet_type: "Non-Vegetarian",
    cuisine_preference: "Indian",
    food_allergies: "",
    food_dislikes: "",
    typical_breakfast: "",
    typical_lunch: "",
    typical_dinner: "",
    snack_habits: "",
    sugary_drink_frequency: "Rarely",
    fried_food_frequency: "Rarely",
    budget_preference: "Moderate",

    fitness_level: "Intermediate",
    gym_access: false,
    home_workout_only: true,
    available_minutes_per_day: 30,
    home_equipment: "None / Bodyweight",
    exercise_limitations: "",
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    } else if (user && !formData.name) {
      setFormData((prev) => ({ ...prev, name: user.full_name }));
    }
  }, [user, isAuthenticated, isLoading, router, formData.name]);

  const handleChange = (
    field: keyof PatientProfile,
    value: string | number | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setApiError(null);
    setSubmitting(true);
    try {
      await patientAPI.createProfile(formData);
      router.push("/patient/profile");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        error.response?.data?.detail || "Failed to save profile. Please check inputs."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  // Calculated BMI preview
  const bmiPreview =
    formData.height_cm > 0
      ? (
          formData.weight_kg /
          ((formData.height_cm / 100) * (formData.height_cm / 100))
        ).toFixed(1)
      : "0.0";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900">
          Patient Profile Setup
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Complete your health profile to personalize AI nutrition, workouts, and health risk analysis.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs font-semibold text-gray-500 mb-2">
          {STEPS.map((step, idx) => (
            <span
              key={step}
              className={idx <= currentStep ? "text-primary-700 font-bold" : ""}
            >
              {idx + 1}. {step}
            </span>
          ))}
        </div>
        <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-600 transition-all duration-300"
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {apiError && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {apiError}
        </div>
      )}

      {/* Step Content Card */}
      <div className="card space-y-6">
        {/* Step 1: Personal */}
        {currentStep === 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              1. Personal Information
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={formData.age}
                  onChange={(e) => handleChange("age", parseInt(e.target.value) || 0)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gender
                </label>
                <select
                  className="input-field"
                  value={formData.gender}
                  onChange={(e) => handleChange("gender", e.target.value)}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Non-Binary</option>
                  <option>Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Blood Group
                </label>
                <select
                  className="input-field"
                  value={formData.blood_group}
                  onChange={(e) => handleChange("blood_group", e.target.value)}
                >
                  <option>A+</option>
                  <option>A-</option>
                  <option>B+</option>
                  <option>B-</option>
                  <option>AB+</option>
                  <option>AB-</option>
                  <option>O+</option>
                  <option>O-</option>
                  <option>Unknown</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Height (cm)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={formData.height_cm}
                  onChange={(e) =>
                    handleChange("height_cm", parseFloat(e.target.value) || 0)
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={formData.weight_kg}
                  onChange={(e) =>
                    handleChange("weight_kg", parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div className="p-3 bg-primary-50 rounded-lg text-sm text-primary-900 flex justify-between items-center">
              <span>Auto-Calculated BMI: <strong>{bmiPreview} kg/m²</strong></span>
              <span className="text-xs text-gray-600">
                (Normal: 18.5 - 24.9)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Occupation
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.occupation}
                  onChange={(e) => handleChange("occupation", e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preferred Language
                </label>
                <select
                  className="input-field"
                  value={formData.preferred_language}
                  onChange={(e) => handleChange("preferred_language", e.target.value)}
                >
                  <option>English</option>
                  <option>Tamil</option>
                  <option>Hindi</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Emergency Contact
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Phone number / Name"
                  value={formData.emergency_contact}
                  onChange={(e) => handleChange("emergency_contact", e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Medical */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              2. Medical History & Restrictions
            </h2>

            <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg">
              <input
                type="checkbox"
                id="existing_liver_disease"
                className="h-5 w-5 text-primary-600 rounded"
                checked={formData.existing_liver_disease}
                onChange={(e) =>
                  handleChange("existing_liver_disease", e.target.checked)
                }
              />
              <label
                htmlFor="existing_liver_disease"
                className="text-sm font-medium text-gray-900 cursor-pointer"
              >
                I have been diagnosed with an existing liver condition (NAFLD, MASLD, Cirrhosis, Hepatitis, etc.)
              </label>
            </div>

            {formData.existing_liver_disease && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Specific Disease Type
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. NAFLD Grade 2, Fatty Liver"
                    value={formData.disease_type}
                    onChange={(e) => handleChange("disease_type", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Diagnosis Date / Year
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. June 2023"
                    value={formData.diagnosis_date}
                    onChange={(e) => handleChange("diagnosis_date", e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Diabetes Status
                </label>
                <select
                  className="input-field"
                  value={formData.diabetes_status}
                  onChange={(e) => handleChange("diabetes_status", e.target.value)}
                >
                  <option>None</option>
                  <option>Pre-Diabetic</option>
                  <option>Type 2 Diabetes</option>
                  <option>Type 1 Diabetes</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Blood Pressure History
                </label>
                <select
                  className="input-field"
                  value={formData.bp_history}
                  onChange={(e) => handleChange("bp_history", e.target.value)}
                >
                  <option>Normal</option>
                  <option>Elevated / Hypertension</option>
                  <option>Low BP</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cholesterol History
                </label>
                <select
                  className="input-field"
                  value={formData.cholesterol_history}
                  onChange={(e) => handleChange("cholesterol_history", e.target.value)}
                >
                  <option>Normal</option>
                  <option>High Triglycerides</option>
                  <option>High LDL</option>
                  <option>Mixed Dyslipidemia</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Medications
                </label>
                <textarea
                  rows={2}
                  className="input-field"
                  placeholder="List active prescriptions or supplements..."
                  value={formData.current_medications}
                  onChange={(e) => handleChange("current_medications", e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Doctor / Medical Restrictions
                </label>
                <textarea
                  rows={2}
                  className="input-field"
                  placeholder="e.g. Avoid high-impact exercise, low sodium..."
                  value={formData.doctor_restrictions}
                  onChange={(e) => handleChange("doctor_restrictions", e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Known Allergies
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Drug or severe allergies"
                  value={formData.allergies}
                  onChange={(e) => handleChange("allergies", e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Family Medical History
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Liver disease, Diabetes in parents"
                  value={formData.family_history}
                  onChange={(e) => handleChange("family_history", e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Lifestyle */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              3. Lifestyle Habits
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alcohol Consumption
                </label>
                <select
                  className="input-field"
                  value={formData.alcohol_consumption}
                  onChange={(e) => handleChange("alcohol_consumption", e.target.value)}
                >
                  <option>None (Teetotaler)</option>
                  <option>Occasional (1-2 drinks/month)</option>
                  <option>Moderate (1-3 drinks/week)</option>
                  <option>Frequent (4+ drinks/week)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Smoking Status
                </label>
                <select
                  className="input-field"
                  value={formData.smoking_status}
                  onChange={(e) => handleChange("smoking_status", e.target.value)}
                >
                  <option>Non-Smoker</option>
                  <option>Former Smoker</option>
                  <option>Current Smoker</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Daily Water Intake (Liters)
                </label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field"
                  value={formData.water_intake_l}
                  onChange={(e) =>
                    handleChange("water_intake_l", parseFloat(e.target.value) || 0)
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Daily Sleep (Hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field"
                  value={formData.sleep_hours}
                  onChange={(e) =>
                    handleChange("sleep_hours", parseFloat(e.target.value) || 0)
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sleep Quality
                </label>
                <select
                  className="input-field"
                  value={formData.sleep_quality}
                  onChange={(e) => handleChange("sleep_quality", e.target.value)}
                >
                  <option>Restful / Excellent</option>
                  <option>Good</option>
                  <option>Fair / Disturbed</option>
                  <option>Poor / Insomnia</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Daily Activity Level
                </label>
                <select
                  className="input-field"
                  value={formData.daily_activity_level}
                  onChange={(e) => handleChange("daily_activity_level", e.target.value)}
                >
                  <option>Sedentary (Desk Job)</option>
                  <option>Lightly Active</option>
                  <option>Moderate</option>
                  <option>Very Active (Physical Labor)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Exercise Frequency
                </label>
                <select
                  className="input-field"
                  value={formData.exercise_frequency}
                  onChange={(e) => handleChange("exercise_frequency", e.target.value)}
                >
                  <option>None</option>
                  <option>1-2 times/week</option>
                  <option>3-4 times/week</option>
                  <option>5+ times/week</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stress Level
                </label>
                <select
                  className="input-field"
                  value={formData.stress_level}
                  onChange={(e) => handleChange("stress_level", e.target.value)}
                >
                  <option>Low</option>
                  <option>Moderate</option>
                  <option>High</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Food Preferences */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              4. Nutrition & Food Preferences
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Diet Type
                </label>
                <select
                  className="input-field"
                  value={formData.diet_type}
                  onChange={(e) => handleChange("diet_type", e.target.value)}
                >
                  <option>Vegetarian</option>
                  <option>Eggetarian</option>
                  <option>Non-Vegetarian</option>
                  <option>Vegan</option>
                  <option>Keto / Low-Carb</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cuisine Preference
                </label>
                <select
                  className="input-field"
                  value={formData.cuisine_preference}
                  onChange={(e) => handleChange("cuisine_preference", e.target.value)}
                >
                  <option>South Indian</option>
                  <option>North Indian</option>
                  <option>Continental / Western</option>
                  <option>Asian</option>
                  <option>Mediterranean</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Budget Preference
                </label>
                <select
                  className="input-field"
                  value={formData.budget_preference}
                  onChange={(e) => handleChange("budget_preference", e.target.value)}
                >
                  <option>Budget-Friendly</option>
                  <option>Moderate</option>
                  <option>Premium / Organic</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sugary Drink Intake
                </label>
                <select
                  className="input-field"
                  value={formData.sugary_drink_frequency}
                  onChange={(e) =>
                    handleChange("sugary_drink_frequency", e.target.value)
                  }
                >
                  <option>Never</option>
                  <option>Rarely (1/month)</option>
                  <option>Weekly (1-2/week)</option>
                  <option>Daily (1+/day)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fried / Junk Food Intake
                </label>
                <select
                  className="input-field"
                  value={formData.fried_food_frequency}
                  onChange={(e) =>
                    handleChange("fried_food_frequency", e.target.value)
                  }
                >
                  <option>Never</option>
                  <option>Rarely</option>
                  <option>Weekly</option>
                  <option>Daily</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Food Allergies
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Peanuts, Lactose, Gluten"
                  value={formData.food_allergies}
                  onChange={(e) => handleChange("food_allergies", e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Food Dislikes
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Mushroom, Seafood"
                  value={formData.food_dislikes}
                  onChange={(e) => handleChange("food_dislikes", e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Fitness */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              5. Fitness & Exercise
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fitness Level
                </label>
                <select
                  className="input-field"
                  value={formData.fitness_level}
                  onChange={(e) => handleChange("fitness_level", e.target.value)}
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Available Workout Time (Mins/Day)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={formData.available_minutes_per_day}
                  onChange={(e) =>
                    handleChange(
                      "available_minutes_per_day",
                      parseInt(e.target.value) || 0
                    )
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <input
                  type="checkbox"
                  id="gym_access"
                  className="h-5 w-5 text-primary-600 rounded"
                  checked={formData.gym_access}
                  onChange={(e) => handleChange("gym_access", e.target.checked)}
                />
                <label htmlFor="gym_access" className="text-sm font-medium text-gray-900">
                  I have access to a commercial gym
                </label>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <input
                  type="checkbox"
                  id="home_workout_only"
                  className="h-5 w-5 text-primary-600 rounded"
                  checked={formData.home_workout_only}
                  onChange={(e) =>
                    handleChange("home_workout_only", e.target.checked)
                  }
                />
                <label
                  htmlFor="home_workout_only"
                  className="text-sm font-medium text-gray-900"
                >
                  Prefer home workouts only
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Exercise Limitations / Joint Pain
              </label>
              <textarea
                rows={2}
                className="input-field"
                placeholder="e.g. Knee pain, Lower back stiffness, avoid heavy lifting..."
                value={formData.exercise_limitations}
                onChange={(e) =>
                  handleChange("exercise_limitations", e.target.value)
                }
              />
            </div>
          </div>
        )}

        {/* Step 6: Review */}
        {currentStep === 5 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">
              6. Review Profile Summary
            </h2>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 text-sm">
              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <h3 className="font-bold text-primary-700 border-b pb-1">
                  Personal Details
                </h3>
                <p><strong>Name:</strong> {formData.name}</p>
                <p><strong>Age / Gender:</strong> {formData.age} yrs / {formData.gender}</p>
                <p><strong>Height / Weight:</strong> {formData.height_cm} cm / {formData.weight_kg} kg</p>
                <p><strong>BMI:</strong> {bmiPreview} kg/m²</p>
                <p><strong>Language:</strong> {formData.preferred_language}</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <h3 className="font-bold text-primary-700 border-b pb-1">
                  Medical Summary
                </h3>
                <p><strong>Liver Disease:</strong> {formData.existing_liver_disease ? `Yes (${formData.disease_type || 'Unspecified'})` : 'None'}</p>
                <p><strong>Diabetes:</strong> {formData.diabetes_status}</p>
                <p><strong>BP History:</strong> {formData.bp_history}</p>
                <p><strong>Medications:</strong> {formData.current_medications || 'None'}</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <h3 className="font-bold text-primary-700 border-b pb-1">
                  Lifestyle & Diet
                </h3>
                <p><strong>Alcohol / Smoking:</strong> {formData.alcohol_consumption} / {formData.smoking_status}</p>
                <p><strong>Water / Sleep:</strong> {formData.water_intake_l}L / {formData.sleep_hours}h ({formData.sleep_quality})</p>
                <p><strong>Diet Type:</strong> {formData.diet_type} ({formData.cuisine_preference})</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <h3 className="font-bold text-primary-700 border-b pb-1">
                  Fitness & Goals
                </h3>
                <p><strong>Fitness Level:</strong> {formData.fitness_level}</p>
                <p><strong>Workout Access:</strong> {formData.home_workout_only ? 'Home Workouts' : 'Gym & Home'}</p>
                <p><strong>Daily Available:</strong> {formData.available_minutes_per_day} mins</p>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="flex justify-between pt-4 border-t">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 0}
            className="btn-secondary text-sm"
          >
            ← Back
          </button>

          {currentStep < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary text-sm"
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary text-sm bg-green-600 hover:bg-green-700"
            >
              {submitting ? "Saving Profile..." : "✓ Complete Registration"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
