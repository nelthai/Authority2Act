import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getATA, getProducts, getQuestions, exportATA } from "../api";
import type { ATADetail, Product, Question } from "../types";

const ANSWER_LABELS: Record<string, string> = {
  yes: "Yes",
  no: "No",
  conditional: "Conditional",
  not_applicable: "N/A",
};

const ANSWER_COLORS: Record<string, string> = {
  yes: "bg-green-100 text-green-800",
  no: "bg-red-100 text-red-800",
  conditional: "bg-yellow-100 text-yellow-800",
  not_applicable: "bg-gray-100 text-gray-500",
};

const NOTIFICATION_LABELS: Record<string, string> = {
  consult: "Consult (before)",
  inform: "Inform (after)",
  neither: "—",
};

export default function ATAReview() {
  const { id } = useParams<{ id: string }>();
  const [ata, setAta] = useState<ATADetail | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const init = async () => {
      const [ataData, prods] = await Promise.all([getATA(id), getProducts()]);
      setAta(ataData);
      setProducts(prods);
      const qs = await getQuestions(ataData.selected_products);
      setQuestions(qs);
      setLoading(false);
    };
    init();
  }, [id]);

  const handleExport = async () => {
    if (!ata) return;
    setExporting(true);
    try {
      const blob = await exportATA(ata.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      const short = ata.customer_short_code || ata.customer_name?.replace(/\s/g, "_");
      a.href = url;
      a.download = `ATA_${short}_v${ata.version}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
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
        ATA not found
      </div>
    );
  }

  const productMap = new Map(products.map((p) => [p.id, p.name]));
  const responseMap = new Map(ata.responses.map((r) => [r.question_id, r]));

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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-navy-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to={`/customers/${ata.customer_id}`}
              className="text-navy-200 hover:text-white text-sm"
            >
              &larr; Back
            </Link>
            <div>
              <h1 className="text-xl font-bold">
                {ata.customer_name} — ATA v{ata.version}
              </h1>
              <p className="text-navy-200 text-sm">Review & Export</p>
            </div>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="bg-white text-navy-700 px-5 py-2 rounded-lg font-medium hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            {exporting ? "Exporting..." : "Export .docx"}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Summary */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Customer</span>
              <p className="font-medium">{ata.customer_name}</p>
            </div>
            <div>
              <span className="text-gray-500">Version</span>
              <p className="font-medium">v{ata.version}</p>
            </div>
            <div>
              <span className="text-gray-500">Status</span>
              <p className="font-medium capitalize">{ata.status}</p>
            </div>
            <div>
              <span className="text-gray-500">Products</span>
              <p className="font-medium">
                {ata.selected_products
                  .map((p) => productMap.get(p) || p)
                  .join(", ")}
              </p>
            </div>
          </div>
        </div>

        {/* Category tables */}
        {categories.map((cat) => (
          <div key={cat.name} className="mb-8">
            <h2 className="text-lg font-bold text-navy-700 mb-3">{cat.name}</h2>
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-navy-700 text-white">
                    <th className="py-2.5 px-4 font-medium">Action</th>
                    <th className="py-2.5 px-4 font-medium text-center">
                      Authorised?
                    </th>
                    <th className="py-2.5 px-4 font-medium text-center">
                      Notification
                    </th>
                    <th className="py-2.5 px-4 font-medium">Products</th>
                    <th className="py-2.5 px-4 font-medium">
                      Conditions / Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cat.questions.map((q) => {
                    const r = responseMap.get(q.id);
                    if (!r) return null;
                    const answer = r.answer;
                    const showNotif = answer === "yes" || answer === "conditional";
                    return (
                      <tr
                        key={q.id}
                        className="border-t border-gray-100"
                      >
                        <td className="py-2.5 px-4 text-gray-900">
                          {q.text
                            .replace("Are we authorised to ", "")
                            .replace("Should we ", "")
                            .replace(/\?$/, "")
                            .replace(/^./, (c) => c.toUpperCase())}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${
                              ANSWER_COLORS[answer] || ""
                            }`}
                          >
                            {ANSWER_LABELS[answer] || answer}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center text-gray-600">
                          {showNotif && r.notification
                            ? NOTIFICATION_LABELS[r.notification] || "—"
                            : "—"}
                        </td>
                        <td className="py-2.5 px-4 text-gray-500 text-xs">
                          {r.applicable_products
                            .map((p) => productMap.get(p) || p)
                            .join(", ")}
                        </td>
                        <td className="py-2.5 px-4 text-gray-500 text-xs">
                          {r.notes || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
