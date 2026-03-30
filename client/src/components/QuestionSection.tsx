import { useState } from "react";
import type { Question, ATAResponseData, Product } from "../types";
import QuestionRow from "./QuestionRow";

interface Props {
  category: string;
  questions: Question[];
  responses: ATAResponseData[];
  allProducts: Product[];
  selectedProducts: string[];
  onUpdateResponse: (
    questionId: string,
    data: { answer: string; notification?: string | null; notes?: string | null }
  ) => void;
  disabled?: boolean;
}

export default function QuestionSection({
  category,
  questions,
  responses,
  allProducts,
  selectedProducts,
  onUpdateResponse,
  disabled,
}: Props) {
  const [open, setOpen] = useState(true);

  const responseMap = new Map(responses.map((r) => [r.question_id, r]));
  const answeredCount = questions.filter((q) => {
    const r = responseMap.get(q.id);
    return r && r.answer !== "not_applicable";
  }).length;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span
            className={`transform transition-transform ${open ? "rotate-90" : ""}`}
          >
            &#9654;
          </span>
          <h3 className="text-lg font-semibold text-navy-700">{category}</h3>
        </div>
        <span className="text-sm text-gray-500">
          {answeredCount} / {questions.length} answered
        </span>
      </button>

      {open && (
        <div className="p-4 space-y-3">
          {questions.map((q) => {
            const response = responseMap.get(q.id);
            if (!response) return null;
            return (
              <QuestionRow
                key={q.id}
                question={q}
                response={response}
                allProducts={allProducts}
                selectedProducts={selectedProducts}
                onUpdate={(data) => onUpdateResponse(q.id, data)}
                disabled={disabled}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
