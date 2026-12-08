"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import { prescriptionAPI, Prescription, PrescriptionItem, adherenceAPI, TodayDoseItem } from "@/lib/api";

export default function PatientPrescriptionsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { t, currentLanguage } = useTranslation();
  const router = useRouter();

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [todayDoses, setTodayDoses] = useState<TodayDoseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [loggingDoseId, setLoggingDoseId] = useState<string | null>(null);
  const [doseMsg, setDoseMsg] = useState<string | null>(null);

  // Audio Voice State
  const [speakingItemId, setSpeakingItemId] = useState<string | null>(null);

  const fetchPrescriptions = useCallback(async () => {
    try {
      setLoading(true);
      const [data, doses] = await Promise.all([
        prescriptionAPI.getMyPrescriptions(),
        adherenceAPI.getTodayDoses().catch(() => []),
      ]);
      setPrescriptions(data);
      setTodayDoses(doses || []);
    } catch (err) {
      console.error("Failed to load patient prescriptions", err);
      setPrescriptions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleMarkDoseTaken = async (dose: TodayDoseItem) => {
    const key = `${dose.prescription_item_id}-${dose.slot}`;
    setLoggingDoseId(key);
    try {
      await adherenceAPI.logDose({
        prescription_item_id: dose.prescription_item_id,
        slot: dose.slot,
        status: "taken",
      });
      setDoseMsg(`${dose.drug_name} marked as taken!`);
      const updatedDoses = await adherenceAPI.getTodayDoses().catch(() => []);
      setTodayDoses(updatedDoses);
      setTimeout(() => setDoseMsg(null), 4000);
    } catch (err) {
      console.error("Failed to log dose", err);
      alert("Failed to record dose. Please try again.");
    } finally {
      setLoggingDoseId(null);
    }
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      if (user?.role === "doctor") {
        router.push("/doctor/prescriptions");
        return;
      }
      fetchPrescriptions();
    }
  }, [isAuthenticated, authLoading, user, router, fetchPrescriptions]);

  // Clean up any speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Audio Voice Reader using browser SpeechSynthesis
  const speakMedication = (item: PrescriptionItem, rx: Prescription) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Speech synthesis is not supported on your browser.");
      return;
    }

    // If already speaking this item, cancel
    if (speakingItemId === item.id) {
      window.speechSynthesis.cancel();
      setSpeakingItemId(null);
      return;
    }

    window.speechSynthesis.cancel();

    let textToSpeak = "";
    let langCode = "en-US";

    if (currentLanguage === "ta") {
      langCode = "ta-IN";
      textToSpeak = `மருந்து: ${item.drug_name}, ${item.strength}. உட்கொள்ளும் அளவு: ${item.dosage}, ${item.frequency}. உட்கொள்ளும் நேரம்: ${item.timing}. `;
      if (item.instructions) {
        textToSpeak += `மருத்துவர் அறிவுரை: ${item.instructions}. `;
      }
      if (rx.notes) {
        textToSpeak += `பொதுவான மருத்துவ குறிப்பு: ${rx.notes}`;
      }
    } else if (currentLanguage === "hi") {
      langCode = "hi-IN";
      textToSpeak = `दवा का नाम: ${item.drug_name}, ${item.strength}। खुराक: ${item.dosage}, ${item.frequency}। लेने का समय: ${item.timing}। `;
      if (item.instructions) {
        textToSpeak += `डॉक्टर के निर्देश: ${item.instructions}। `;
      }
      if (rx.notes) {
        textToSpeak += `सामान्य चिकित्सकीय सलाह: ${rx.notes}`;
      }
    } else {
      langCode = "en-US";
      textToSpeak = `Medication: ${item.drug_name}, ${item.strength}. Take ${item.dosage}, ${item.frequency}. Scheduled for ${item.timing}. Duration is ${item.duration}. `;
      if (item.instructions) {
        textToSpeak += `Doctor's instruction: ${item.instructions}. `;
      }
      if (rx.notes) {
        textToSpeak += `Doctor notes: ${rx.notes}`;
      }
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langCode;
    utterance.rate = 0.9; // Slightly measured rate for accessibility
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setSpeakingItemId(item.id);
    };

    utterance.onend = () => {
      setSpeakingItemId(null);
    };

    utterance.onerror = () => {
      setSpeakingItemId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Download PDF
  const handleDownloadPdf = async (rx: Prescription) => {
    setDownloadingId(rx.id);
    try {
      await prescriptionAPI.downloadPdf(rx.id, `Prescription_${rx.prescription_id}.pdf`);
    } catch (err) {
      console.error("Failed to download PDF", err);
      alert("Failed to download pharmacy prescription PDF. Please try again.");
    } finally {
      setDownloadingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  const activePrescriptions = prescriptions.filter((rx) => rx.status === "active");
  const pastPrescriptions = prescriptions.filter((rx) => rx.status !== "active");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              💊 Clinical Records
            </span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 mt-2">
            {t("prescriptions.title")}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {t("prescriptions.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/routine"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>⏰</span>
            <span>24h Daily Routine</span>
          </Link>
          <Link
            href="/dashboard"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>📊</span>
            <span>Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Compliance / Medical Notice */}
      <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded-r-xl text-xs text-indigo-950 flex items-start gap-3">
        <span className="text-xl">🛡️</span>
        <div>
          <span className="font-bold block">
            {t("prescriptions.importantNotice")}
          </span>
          <span className="text-indigo-800 text-[11px]">
            Prescriptions are issued by your registered attending physician and synchronized directly into your daily routine schedule. Click the speaker icon on any medication to listen to spoken instructions.
          </span>
        </div>
      </div>

      {prescriptions.length === 0 ? (
        <div className="card text-center py-16 space-y-4">
          <span className="text-5xl block">💊</span>
          <h2 className="text-xl font-bold text-gray-800">
            {t("prescriptions.noPrescriptions")}
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {t("prescriptions.noPrescriptionsDesc")}
          </p>
          <Link href="/dashboard" className="btn-primary text-xs inline-flex mt-2">
            Back to Dashboard
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section 21: Today's Dose Schedule & Adherence Logging */}
          {todayDoses.length > 0 && (
            <div id="rx-today-adherence" className="card bg-white border border-indigo-100 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">⏰</span>
                  <div>
                    <h2 className="text-base font-bold text-gray-900">{t("prescriptions.todayDoses")}</h2>
                    <p className="text-xs text-gray-500">{t("prescriptions.adherenceNotice")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-gray-600">
                    {todayDoses.filter((d) => d.is_taken).length} / {todayDoses.length} {t("prescriptions.doseTaken")}
                  </span>
                  <div className="w-28 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${(todayDoses.filter((d) => d.is_taken).length / (todayDoses.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {doseMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-2.5 rounded-lg flex items-center justify-between">
                  <span>✓ {doseMsg}</span>
                  <button onClick={() => setDoseMsg(null)} className="text-emerald-600 font-bold ml-2">✕</button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayDoses.map((dose, idx) => {
                  const slotLabel =
                    dose.slot === "morning"
                      ? t("prescriptions.morningSlot")
                      : dose.slot === "afternoon"
                      ? t("prescriptions.afternoonSlot")
                      : t("prescriptions.nightSlot");
                  const isLogging = loggingDoseId === `${dose.prescription_item_id}-${dose.slot}`;

                  return (
                    <div
                      key={`today-dose-${dose.prescription_item_id}-${dose.slot}-${idx}`}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                        dose.is_taken ? "bg-emerald-50/40 border-emerald-200" : "bg-white border-gray-200"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            {slotLabel} • {dose.meal_timing || "After food"}
                          </span>
                          {dose.is_taken && (
                            <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              ✓ {t("prescriptions.doseTaken")}
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-gray-900 text-sm">{dose.drug_name}</h4>
                        <p className="text-xs text-gray-500">{dose.dosage} ({dose.strength})</p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-100">
                        {dose.is_taken ? (
                          <span className="text-[11px] text-gray-400">Scheduled for today completed</span>
                        ) : (
                          <button
                            onClick={() => handleMarkDoseTaken(dose)}
                            disabled={isLogging}
                            className="btn-primary text-xs w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1"
                          >
                            {isLogging ? "Saving..." : `✓ ${t("prescriptions.markTaken")}`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Prescriptions Section */}
          {activePrescriptions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{t("prescriptions.activePrescriptions")}</span>
                  <span className="text-xs bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full">
                    {activePrescriptions.length}
                  </span>
                </h2>
              </div>

              <div className="space-y-6">
                {activePrescriptions.map((rx) => (
                  <PrescriptionCard
                    key={rx.id}
                    rx={rx}
                    speakingItemId={speakingItemId}
                    onSpeak={speakMedication}
                    onDownloadPdf={handleDownloadPdf}
                    downloading={downloadingId === rx.id}
                    t={t}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Past / Completed Prescriptions */}
          {pastPrescriptions.length > 0 && (
            <div className="space-y-4 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-700 flex items-center gap-2">
                  <span>📁</span>
                  <span>{t("prescriptions.pastPrescriptions")}</span>
                  <span className="text-xs bg-gray-200 text-gray-700 font-bold px-2 py-0.5 rounded-full">
                    {pastPrescriptions.length}
                  </span>
                </h2>
              </div>

              <div className="space-y-6">
                {pastPrescriptions.map((rx) => (
                  <PrescriptionCard
                    key={rx.id}
                    rx={rx}
                    speakingItemId={speakingItemId}
                    onSpeak={speakMedication}
                    onDownloadPdf={handleDownloadPdf}
                    downloading={downloadingId === rx.id}
                    t={t}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface PrescriptionCardProps {
  rx: Prescription;
  speakingItemId: string | null;
  onSpeak: (item: PrescriptionItem, rx: Prescription) => void;
  onDownloadPdf: (rx: Prescription) => void;
  downloading: boolean;
  t: (key: string) => string;
}

function PrescriptionCard({
  rx,
  speakingItemId,
  onSpeak,
  onDownloadPdf,
  downloading,
  t,
}: PrescriptionCardProps) {
  const isActive = rx.status === "active";
  const isCompleted = rx.status === "completed";

  return (
    <div
      className={`rounded-2xl border bg-white shadow-xs p-6 space-y-5 transition-all ${
        isActive
          ? "border-indigo-200 ring-1 ring-indigo-50"
          : "border-gray-200 opacity-85"
      }`}
    >
      {/* Rx Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-black text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md">
              ℞ {rx.prescription_id}
            </span>
            <span
              className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                isActive
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                  : isCompleted
                  ? "bg-blue-100 text-blue-800 border border-blue-300"
                  : "bg-gray-200 text-gray-700 border border-gray-300"
              }`}
            >
              {rx.status === "active"
                ? t("prescriptions.statusActive")
                : rx.status === "completed"
                ? t("prescriptions.statusCompleted")
                : t("prescriptions.statusDiscontinued")}
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-1.5 flex flex-wrap gap-x-4">
            <span>
              {t("prescriptions.issuedOn")}: <strong>{rx.issued_date} ({rx.issued_time})</strong>
            </span>
            {rx.doctor && (
              <span>
                {t("prescriptions.issuedBy")}: <strong className="text-gray-900">{rx.doctor.full_name}</strong>
                {rx.doctor.qualification ? ` (${rx.doctor.qualification})` : ""}
                {rx.doctor.medical_registration_id ? ` • Reg: ${rx.doctor.medical_registration_id}` : ""}
              </span>
            )}
          </div>
        </div>

        {/* Download PDF Button */}
        <div>
          <button
            onClick={() => onDownloadPdf(rx)}
            disabled={downloading}
            className="btn-primary text-xs px-4 py-2 bg-indigo-700 hover:bg-indigo-800 shadow-xs flex items-center gap-1.5 font-bold"
          >
            {downloading ? (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Downloading...</span>
              </span>
            ) : (
              <>
                <span>📄</span>
                <span>{t("prescriptions.downloadPdf")}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Medication Line Items */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
          Prescribed Medications ({rx.items.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rx.items.map((it) => {
            const isSpeaking = speakingItemId === it.id;

            return (
              <div
                key={it.id}
                className={`p-4 rounded-xl border transition-all space-y-3 relative ${
                  isSpeaking
                    ? "border-indigo-500 bg-indigo-50/50 shadow-md ring-2 ring-indigo-400"
                    : "border-gray-200 bg-gray-50/50 hover:bg-white hover:border-gray-300"
                }`}
              >
                {/* Drug name & Speak Button */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-gray-900 leading-tight">
                      {it.drug_name}
                    </h4>
                    <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded mt-1">
                      {it.strength}
                    </span>
                  </div>

                  {/* Audio Listen Button */}
                  <button
                    onClick={() => onSpeak(it, rx)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-all ${
                      isSpeaking
                        ? "bg-indigo-600 text-white shadow-sm scale-105"
                        : "bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50"
                    }`}
                    title="Listen to spoken instructions"
                  >
                    <span>{isSpeaking ? "⏹️" : "🔊"}</span>
                    <span>
                      {isSpeaking
                        ? t("prescriptions.playingAudio")
                        : t("prescriptions.listenExplanation")}
                    </span>
                  </button>
                </div>

                {/* Dosage, Frequency, Duration */}
                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-gray-200 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">
                      {t("prescriptions.dosage")}
                    </span>
                    <span className="font-bold text-gray-800">{it.dosage}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">
                      {t("prescriptions.frequency")}
                    </span>
                    <span className="font-semibold text-gray-800">{it.frequency}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">
                      {t("prescriptions.duration")}
                    </span>
                    <span className="font-semibold text-gray-800">{it.duration}</span>
                  </div>
                </div>

                {/* Timing Schedule with icon pills */}
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-2.5 text-xs text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>⏰</span>
                    <span>{t("prescriptions.timing")}:</span>
                    <span className="text-amber-900 font-extrabold">{it.timing}</span>
                  </div>
                </div>

                {/* Specific Instructions */}
                {it.instructions && (
                  <div className="text-xs text-gray-600 bg-white p-2 rounded-lg border border-gray-100">
                    <span className="font-bold text-gray-700">Instructions: </span>
                    <span>{it.instructions}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Doctor Overall Advice */}
      {rx.notes && (
        <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 text-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
            {t("prescriptions.doctorNotes")}
          </span>
          <p className="text-gray-800 leading-relaxed font-medium">
            {rx.notes}
          </p>
        </div>
      )}
    </div>
  );
}
