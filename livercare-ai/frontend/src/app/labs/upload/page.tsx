"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { labAPI, LabValueItem, OCRExtractionResult } from "@/lib/api";

const COMMON_PARAMETERS = [
  { name: "ALT", unit: "U/L" },
  { name: "AST", unit: "U/L" },
  { name: "ALP", unit: "U/L" },
  { name: "GGT", unit: "U/L" },
  { name: "Total Bilirubin", unit: "mg/dL" },
  { name: "Direct Bilirubin", unit: "mg/dL" },
  { name: "Albumin", unit: "g/dL" },
  { name: "Total Protein", unit: "g/dL" },
  { name: "Platelet Count", unit: "x10^3/µL" },
  { name: "Hemoglobin", unit: "g/dL" },
  { name: "Total Cholesterol", unit: "mg/dL" },
  { name: "HDL", unit: "mg/dL" },
  { name: "LDL", unit: "mg/dL" },
  { name: "Triglycerides", unit: "mg/dL" },
  { name: "Fasting Glucose", unit: "mg/dL" },
  { name: "HbA1c", unit: "%" },
  { name: "Creatinine", unit: "mg/dL" },
];

export default function LabUploadPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [reportType, setReportType] = useState("LFT");
  const [reportDate, setReportDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");

  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] =
    useState<Record<string, LabValueItem>>({});
  const [overallConfidence, setOverallConfidence] = useState<number | null>(
    null
  );
  const [hasExtracted, setHasExtracted] = useState(false);
  const [rawText, setRawText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // New parameter manual add
  const [newParamName, setNewParamName] = useState("");
  const [newParamValue, setNewParamValue] = useState("");
  const [newParamUnit, setNewParamUnit] = useState("U/L");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, authLoading, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setError(null);
    }
  };

  const handleExtract = async () => {
    if (!selectedFile) {
      setError("Please select a file to upload.");
      return;
    }

    setExtracting(true);
    setError(null);
    try {
      const result: OCRExtractionResult = await labAPI.uploadAndExtract(
        selectedFile,
        reportType
      );
      setExtractedData(result.extracted_values);
      setOverallConfidence(result.overall_confidence);
      setRawText(result.raw_text);
      setHasExtracted(true);
      if (Object.keys(result.extracted_values).length === 0) {
        setError(
          "OCR did not detect standard lab parameters automatically. You can add them manually below."
        );
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setError(
        error.response?.data?.detail ||
          "Failed to process OCR. Please review inputs manually."
      );
      setHasExtracted(true);
    } finally {
      setExtracting(false);
    }
  };

  const handleValueChange = (
    param: string,
    field: keyof LabValueItem,
    value: string | number | boolean
  ) => {
    setExtractedData((prev) => ({
      ...prev,
      [param]: {
        ...prev[param],
        [field]: value,
      },
    }));
  };

  const handleRemoveParam = (param: string) => {
    setExtractedData((prev) => {
      const updated = { ...prev };
      delete updated[param];
      return updated;
    });
  };

  const handleAddParam = () => {
    if (!newParamName.trim() || !newParamValue.trim()) return;
    setExtractedData((prev) => ({
      ...prev,
      [newParamName.trim()]: {
        value: parseFloat(newParamValue) || newParamValue,
        unit: newParamUnit,
        confidence: 1.0,
        flagged: false,
      },
    }));
    setNewParamName("");
    setNewParamValue("");
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await labAPI.saveReport({
        file: selectedFile,
        reportType,
        reportDate,
        extractedValues: extractedData,
        notes,
      });
      setSuccess("Lab report saved successfully!");
      setTimeout(() => {
        router.push("/labs/timeline");
      }, 1200);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setError(
        error.response?.data?.detail || "Failed to save lab report."
      );
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Upload Lab Report & OCR Extraction
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Upload PDF reports or scanned images. Our OCR engine parses LFT and
          blood markers into structured data with confidence verification.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Step 1: Upload & File selection */}
      <div className="card space-y-6 mb-8">
        <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
          1. Select File & Report Details
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Report Type
            </label>
            <select
              className="input-field"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="LFT">Liver Function Test (LFT)</option>
              <option value="blood">Complete Blood Count (CBC)</option>
              <option value="lipid">Lipid Profile</option>
              <option value="ultrasound">Ultrasound Abdomen</option>
              <option value="fibroscan">FibroScan / Elastography</option>
              <option value="biopsy">Liver Biopsy</option>
              <option value="prescription">Doctor Prescription</option>
              <option value="other">Other Lab Test</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Report Date
            </label>
            <input
              type="date"
              className="input-field"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
            />
          </div>
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 hover:border-primary-500 rounded-xl p-8 text-center cursor-pointer transition-colors bg-gray-50 hover:bg-primary-50/20"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.tiff,.webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="text-4xl mb-2">📄</div>
          {selectedFile ? (
            <div>
              <p className="font-semibold text-primary-700">
                {selectedFile.name}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Click to
                change file
              </p>
            </div>
          ) : (
            <div>
              <p className="font-semibold text-gray-700">
                Drag & drop your lab report here, or{" "}
                <span className="text-primary-600">browse files</span>
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Supports PDF, JPG, PNG up to 20MB
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleExtract}
            disabled={!selectedFile || extracting}
            className="btn-primary text-sm"
          >
            {extracting ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Extracting via OCR...
              </span>
            ) : (
              "🔍 Run OCR Extraction"
            )}
          </button>
        </div>
      </div>

      {/* Step 2: Review & Edit Extracted Values */}
      {hasExtracted && (
        <div className="card space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3 gap-2">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                2. Review & Correct Extracted Parameters
              </h2>
              <p className="text-xs text-gray-500">
                Verify values before saving to medical timeline. Flagged values
                indicate lower OCR confidence.
              </p>
            </div>
            {overallConfidence !== null && (
              <div className="bg-primary-50 px-3 py-1.5 rounded-lg border border-primary-200 text-xs">
                Extraction Confidence:{" "}
                <strong className="text-primary-800">
                  {Math.round(overallConfidence * 100)}%
                </strong>
              </div>
            )}
          </div>

          {/* Parameters Table */}
          {Object.keys(extractedData).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500">
                    <th className="py-2.5 px-3">Parameter</th>
                    <th className="py-2.5 px-3">Value</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Confidence</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {Object.entries(extractedData).map(([param, item]) => (
                    <tr
                      key={param}
                      className={item.flagged ? "bg-amber-50/50" : ""}
                    >
                      <td className="py-2 px-3 font-medium text-gray-800">
                        {param}
                        {item.flagged && (
                          <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Check
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          className="w-24 rounded border border-gray-300 px-2 py-1 text-sm font-semibold"
                          value={item.value}
                          onChange={(e) =>
                            handleValueChange(param, "value", e.target.value)
                          }
                        />
                      </td>
                      <td className="py-2 px-3 text-gray-500">{item.unit}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded ${
                            item.confidence >= 0.8
                              ? "bg-green-100 text-green-800"
                              : item.confidence >= 0.6
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {Math.round(item.confidence * 100)}%
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleRemoveParam(param)}
                          className="text-red-500 hover:text-red-700 text-xs"
                        >
                          ✕ Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 italic">
              No parameters currently listed. Add below.
            </p>
          )}

          {/* Add missing parameter */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-xs font-bold text-gray-700 uppercase mb-2">
              + Add Missing Lab Parameter
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                className="input-field text-xs py-1.5"
                value={newParamName}
                onChange={(e) => {
                  setNewParamName(e.target.value);
                  const matched = COMMON_PARAMETERS.find(
                    (p) => p.name === e.target.value
                  );
                  if (matched) setNewParamUnit(matched.unit);
                }}
              >
                <option value="">Select Parameter...</option>
                {COMMON_PARAMETERS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.unit})
                  </option>
                ))}
              </select>

              <input
                type="number"
                step="0.01"
                placeholder="Value"
                className="input-field text-xs py-1.5"
                value={newParamValue}
                onChange={(e) => setNewParamValue(e.target.value)}
              />

              <input
                type="text"
                placeholder="Unit"
                className="input-field text-xs py-1.5"
                value={newParamUnit}
                onChange={(e) => setNewParamUnit(e.target.value)}
              />

              <button
                type="button"
                onClick={handleAddParam}
                className="btn-secondary text-xs py-1.5"
              >
                + Add Parameter
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Clinician / Patient Notes (Optional)
            </label>
            <textarea
              rows={2}
              className="input-field text-sm"
              placeholder="e.g. Fasting 12 hrs, tested at Apollo Labs..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end pt-4 border-t">
            <button
              onClick={handleSave}
              disabled={saving || Object.keys(extractedData).length === 0}
              className="btn-primary text-sm bg-green-600 hover:bg-green-700"
            >
              {saving ? "Saving Report..." : "✓ Confirm & Save to Timeline"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
