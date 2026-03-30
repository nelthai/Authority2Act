import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getCustomer, getProducts, createATA } from "../api";
import type { CustomerDetail as CustomerDetailType, Product } from "../types";
import ProductSelector from "../components/ProductSelector";

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800",
  complete: "bg-green-100 text-green-800",
  exported: "bg-blue-100 text-blue-800",
};

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerDetailType | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewATA, setShowNewATA] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([getCustomer(id), getProducts()]).then(([c, p]) => {
      setCustomer(c);
      setProducts(p);
      setLoading(false);
    });
  }, [id]);

  const handleCreateATA = async () => {
    if (!id || selectedProducts.length === 0) return;
    setCreating(true);
    try {
      const ata = await createATA(id, selectedProducts);
      navigate(`/ata/edit/${ata.id}`);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">
        Customer not found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-navy-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link to="/dashboard" className="text-navy-200 hover:text-white text-sm">
            &larr; Dashboard
          </Link>
          <h1 className="text-xl font-bold">{customer.name}</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Customer info */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Short Code</span>
              <p className="font-medium">{customer.short_code || "—"}</p>
            </div>
            <div>
              <span className="text-gray-500">Contact</span>
              <p className="font-medium">{customer.contact || "—"}</p>
            </div>
            <div>
              <span className="text-gray-500">Email</span>
              <p className="font-medium">{customer.email || "—"}</p>
            </div>
            <div>
              <span className="text-gray-500">Created</span>
              <p className="font-medium">
                {new Date(customer.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {/* ATA list */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">ATA Documents</h2>
          <button
            onClick={() => setShowNewATA(!showNewATA)}
            className="bg-navy-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-navy-800 transition-colors"
          >
            + New ATA
          </button>
        </div>

        {showNewATA && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">
              Select products in use by this customer:
            </h3>
            <ProductSelector
              products={products}
              selected={selectedProducts}
              onChange={setSelectedProducts}
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleCreateATA}
                disabled={creating || selectedProducts.length === 0}
                className="bg-navy-700 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-navy-800 disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create ATA"}
              </button>
              <button
                onClick={() => setShowNewATA(false)}
                className="px-4 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          {customer.atas.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No ATA documents yet. Create one to get started.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Version
                  </th>
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Products
                  </th>
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Shareable Link
                  </th>
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Updated
                  </th>
                  <th className="py-3 px-4 text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {customer.atas.map((ata) => (
                  <tr
                    key={ata.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4 font-medium">v{ata.version}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${
                          STATUS_BADGE[ata.status] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {ata.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {ata.selected_products.join(", ")}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/ata/${ata.token}`;
                          navigator.clipboard.writeText(url);
                        }}
                        className="text-xs text-navy-600 hover:underline"
                        title="Copy shareable link"
                      >
                        Copy Link
                      </button>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {new Date(ata.updated_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 flex gap-2">
                      {ata.status === "draft" ? (
                        <Link
                          to={`/ata/edit/${ata.id}`}
                          className="text-sm text-navy-700 hover:underline font-medium"
                        >
                          Edit
                        </Link>
                      ) : (
                        <Link
                          to={`/ata/review/${ata.id}`}
                          className="text-sm text-navy-700 hover:underline font-medium"
                        >
                          Review
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
