import { useState } from "react";
import type { Question, ATAResponseData, Product } from "../types";

interface Props {
  question: Question;
  response: ATAResponseData;
  allProducts: Product[];
  selectedProducts: string[];
  onUpdate: (data: {
    answer: string;
    notification?: string | null;
    notes?: string | null;
  }) => void;
  disabled?: boolean;
}

const ANSWER_OPTIONS = [
  { value: "yes", label: "Yes", color: "bg-green-100 text-green-800 border-green-300" },
  { value: "no", label: "No", color: "bg-red-100 text-red-800 border-red-300" },
  { value: "conditional", label: "Conditional", color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
];

const NOTIFICATION_OPTIONS = [
  { value: "consult", label: "Consult (before)" },
  { value: "inform", label: "Inform (after)" },
  { value: "neither", label: "Neither" },
];

export default function QuestionRow({
  question,
  response,
  allProducts,
  selectedProducts,
  onUpdate,
  disabled,
}: Props) {
  const [showHelp, setShowHelp] = useState(false);
  const showNotification = response.answer === "yes" || response.answer === "conditional";
  const showNotes = response.answer === "conditional";

  const applicableProducts = allProducts.filter(
    (p) => response.applicable_products.includes(p.id)
  );

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-medium text-gray-900">{question.text}</p>
            {question.help_text && (
              <button
                type="button"
                onClick={() => setShowHelp(!showHelp)}
                className="text-gray-400 hover:text-gray-600 text-sm flex-shrink-0"
                title="More info"
              >
                ?
              </button>
            )}
          </div>

          {showHelp && (
            <p className="text-sm text-gray-500 mt-1">{question.help_text}</p>
          )}

          <div className="flex flex-wrap gap-1 mt-2">
            {applicableProducts.map((p) => (
              <span
                key={p.id}
                className="inline-block text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded"
              >
                {p.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Answer buttons */}
      <div className="flex gap-2 mt-3">
        {ANSWER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() =>
              onUpdate({
                answer: opt.value,
                notification: opt.value === "no" ? null : response.notification,
                notes: opt.value === "conditional" ? response.notes : null,
              })
            }
            disabled={disabled}
            className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
              response.answer === opt.value
                ? opt.color + " font-medium"
                : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
            } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Notification preference */}
      {showNotification && (
        <div className="mt-3">
          <label className="text-sm text-gray-600 font-medium">
            Notification preference:
          </label>
          <div className="flex gap-2 mt-1">
            {NOTIFICATION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onUpdate({
                    answer: response.answer,
                    notification: opt.value,
                    notes: response.notes,
                  })
                }
                disabled={disabled}
                className={`px-3 py-1 text-xs rounded-md border transition-all ${
                  response.notification === opt.value
                    ? "bg-navy-50 text-navy-700 border-navy-300 font-medium"
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
                } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conditional notes */}
      {showNotes && (
        <div className="mt-3">
          <label className="text-sm text-gray-600 font-medium">
            Conditions / Notes (required):
          </label>
          <textarea
            value={response.notes || ""}
            onChange={(e) =>
              onUpdate({
                answer: response.answer,
                notification: response.notification,
                notes: e.target.value,
              })
            }
            disabled={disabled}
            className="mt-1 w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-navy-500 focus:border-navy-500 disabled:opacity-60"
            rows={2}
            placeholder="Describe the conditions under which this action is authorised..."
          />
        </div>
      )}
    </div>
  );
}
