import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getATA,
  getATAByToken,
  getProducts,
  getQuestions,
  updateResponse,
  updateATAStatus,
} from "../api";
import type { ATADetail, Product, Question } from "../types";
import ProgressBar from "../components/ProgressBar";
import QuestionSection from "../components/QuestionSection";

export default function ATAEditor() {
  const { id, token } = useParams<{ id?: string; token?: string }>();
  const navigate = useNavigate();
  const [ata, setAta] = useState<ATADetail | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);

  const isTokenAccess = !!token;

  const loadATA = useCallback(async () => {
    const ataData = token ? await getATAByToken(token) : id ? await getATA(id) : null;
    if (!ataData) return;
    setAta(ataData);
    return ataData;
  }, [id, token]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [prods, ataData] = await Promise.all([getProducts(), loadATA()]);
        setProducts(prods);
        if (ataData) {
          const qs = await getQuestions(ataData.selected_products);
          setQuestions(qs);
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadATA]);

  const handleUpdateResponse = async (
    questionId: string,
    data: { answer: string; notification?: string | null; notes?: string | null }
  ) => {
    if (!ata) return;
    setSaving(true);
    try {
      const updated = await updateResponse(ata.id, questionId, data);
      setAta((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          responses: prev.responses.map((r) =>
            r.question_id === questionId ? { ...r, ...updated } : r
          ),
        };
      });
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!ata) return;
    setCompleting(true);
    try {
      await updateATAStatus(ata.id, "complete");
      if (isTokenAccess) {
        await loadATA();
      } else {
        navigate(`/ata/review/${ata.id}`);
      }
    } finally {
      setCompleting(false);
    }
  };

  const handleReopen = async () => {
    if (!ata) return;
    try {
      await updateATAStatus(ata.id, "draft");
      await loadATA();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  if (!ata) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">
        ATA document not found
      </div>
    );
  }

  const isDraft = ata.status === "draft";

  // Group questions by category
  const categories: { name: string; questions: Question[] }[] = [];
  const seen = new Set<string>();
  for (const q of questions) {
    if (!seen.has(q.category)) {
      seen.add(q.category);
      categories.push({ name: q.category, questions: [] });
    }
    categories.find((c) => c.name === q.category)!.questions.push(q);
  }

  const applicableResponses = ata.responses.filter((r) => {
    const q = questions.find((qq) => qq.id === r.question_id);
    return !!q;
  });
  const answeredCount = applicableResponses.filter(
    (r) => r.answer !== "not_applicable"
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-navy-700 text-white">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {!isTokenAccess && (
                <Link
                  to={`/customers/${ata.customer_id}`}
                  className="text-navy-200 hover:text-white text-sm"
                >
                  &larr; Back
                </Link>
              )}
              <div>
                <h1 className="text-xl font-bold">
                  {ata.customer_name} — ATA v{ata.version}
                </h1>
                <p className="text-navy-200 text-sm">
                  {isDraft ? "Fill in the questionnaire below" : "This ATA is complete (read-only)"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {saving && (
                <span className="text-navy-200 text-xs">Saving...</span>
              )}
              <span
                className={`px-2 py-1 text-xs rounded-full font-medium ${
                  isDraft
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-green-100 text-green-800"
                }`}
              >
                {ata.status}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Progress */}
        <div className="mb-6">
          <ProgressBar answered={answeredCount} total={applicableResponses.length} />
        </div>

        {/* Products summary */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-600 mb-2">
            Selected Products
          </h3>
          <div className="flex flex-wrap gap-2">
            {ata.selected_products.map((pid) => {
              const p = products.find((pp) => pp.id === pid);
              return (
                <span
                  key={pid}
                  className="inline-block text-sm px-3 py-1 bg-navy-50 text-navy-700 rounded-full"
                >
                  {p?.name || pid}
                </span>
              );
            })}
          </div>
        </div>

        {/* Question sections */}
        <div className="space-y-4 mb-8">
          {categories.map((cat) => (
            <QuestionSection
              key={cat.name}
              category={cat.name}
              questions={cat.questions}
              responses={ata.responses}
              allProducts={products}
              selectedProducts={ata.selected_products}
              onUpdateResponse={handleUpdateResponse}
              disabled={!isDraft}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          {isDraft ? (
            <button
              onClick={handleComplete}
              disabled={completing}
              className="bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {completing ? "Completing..." : "Mark as Complete"}
            </button>
          ) : (
            <>
              <button
                onClick={handleReopen}
                className="px-4 py-2 rounded-lg text-sm text-gray-600 border border-gray-300 hover:bg-gray-50"
              >
                Reopen for Editing
              </button>
              {!isTokenAccess && (
                <Link
                  to={`/ata/review/${ata.id}`}
                  className="bg-navy-700 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-navy-800 transition-colors"
                >
                  Go to Review
                </Link>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
