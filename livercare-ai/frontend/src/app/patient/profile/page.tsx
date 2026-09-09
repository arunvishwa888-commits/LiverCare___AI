"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { patientAPI, PatientProfile } from "@/lib/api";

export default function PatientProfilePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      patientAPI
        .getProfile()
        .then((data) => {
          setProfile(data);
          setLoading(false);
        })
        .catch(() => {
          // If profile doesn't exist, redirect to registration wizard
          router.push("/patient/register");
        });
    }
  }, [isAuthenticated, authLoading, router]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await patientAPI.updateProfile(profile);
      setProfile(updated);
      setEditing(false);
      setSuccess("Patient profile updated successfully!");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setError(
        error.response?.data?.detail || "Failed to update patient profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white p-6 rounded-xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
          <p className="text-sm text-gray-500">
            {profile.age} yrs • {profile.gender} • BMI: {profile.bmi || "N/A"} kg/m² ({profile.diet_type})
          </p>
        </div>
        <div className="flex gap-3">
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn-primary text-sm"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="btn-primary text-sm"
            >
              ✏️ Edit Profile
            </button>
          )}
        </div>
      </div>

      {success && (
        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {/* Section 1: Personal */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
            👤 Personal Details
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="text-gray-500 block">Height (cm)</span>
              {editing ? (
                <input
                  type="number"
                  className="input-field"
                  value={profile.height_cm}
                  onChange={(e) =>
                    setProfile({ ...profile, height_cm: parseFloat(e.target.value) || 0 })
                  }
                />
              ) : (
                <span className="font-semibold">{profile.height_cm} cm</span>
              )}
            </div>
            <div>
              <span className="text-gray-500 block">Weight (kg)</span>
              {editing ? (
                <input
                  type="number"
                  className="input-field"
                  value={profile.weight_kg}
                  onChange={(e) =>
                    setProfile({ ...profile, weight_kg: parseFloat(e.target.value) || 0 })
                  }
                />
              ) : (
                <span className="font-semibold">{profile.weight_kg} kg</span>
              )}
            </div>
            <div>
              <span className="text-gray-500 block">Blood Group</span>
              {editing ? (
                <input
                  type="text"
                  className="input-field"
                  value={profile.blood_group || ""}
                  onChange={(e) => setProfile({ ...profile, blood_group: e.target.value })}
                />
              ) : (
                <span className="font-semibold">{profile.blood_group || "Unknown"}</span>
              )}
            </div>
            <div>
              <span className="text-gray-500 block">Preferred Language</span>
              <span className="font-semibold">{profile.preferred_language}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Emergency Contact</span>
              <span className="font-semibold">{profile.emergency_contact || "None"}</span>
            </div>
          </div>
        </div>

        {/* Section 2: Medical */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
            🩺 Medical History
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-gray-500 block">Existing Liver Condition</span>
              <span className="font-semibold">
                {profile.existing_liver_disease
                  ? `Yes (${profile.disease_type || "Unspecified"})`
                  : "No"}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block">Diabetes Status</span>
              <span className="font-semibold">{profile.diabetes_status}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Current Medications</span>
              <span className="font-semibold">{profile.current_medications || "None"}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Doctor Restrictions</span>
              <span className="font-semibold text-amber-700">{profile.doctor_restrictions || "None"}</span>
            </div>
          </div>
        </div>

        {/* Section 3: Lifestyle */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
            🌿 Lifestyle & Habits
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="text-gray-500 block">Alcohol Consumption</span>
              <span className="font-semibold">{profile.alcohol_consumption}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Smoking Status</span>
              <span className="font-semibold">{profile.smoking_status}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Daily Water Intake</span>
              <span className="font-semibold">{profile.water_intake_l} Liters</span>
            </div>
            <div>
              <span className="text-gray-500 block">Sleep Hours</span>
              <span className="font-semibold">{profile.sleep_hours} hrs ({profile.sleep_quality})</span>
            </div>
            <div>
              <span className="text-gray-500 block">Daily Activity</span>
              <span className="font-semibold">{profile.daily_activity_level}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
