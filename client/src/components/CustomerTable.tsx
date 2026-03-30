import { Link } from "react-router-dom";
import type { CustomerSummary } from "../types";

interface Props {
  customers: CustomerSummary[];
}

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800",
  complete: "bg-green-100 text-green-800",
  exported: "bg-blue-100 text-blue-800",
};

export default function CustomerTable({ customers }: Props) {
  if (customers.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No customers yet. Create one to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              Customer
            </th>
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              Short Code
            </th>
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              Contact
            </th>
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              ATAs
            </th>
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              Latest Status
            </th>
            <th className="py-3 px-4 text-sm font-semibold text-gray-600">
              Created
            </th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr
              key={c.id}
              className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <td className="py-3 px-4">
                <Link
                  to={`/customers/${c.id}`}
                  className="text-navy-700 font-medium hover:underline"
                >
                  {c.name}
                </Link>
              </td>
              <td className="py-3 px-4 text-gray-500 text-sm">
                {c.short_code || "—"}
              </td>
              <td className="py-3 px-4 text-gray-500 text-sm">
                {c.contact || "—"}
              </td>
              <td className="py-3 px-4 text-gray-500 text-sm">{c.ata_count}</td>
              <td className="py-3 px-4">
                {c.latest_status ? (
                  <span
                    className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${
                      STATUS_BADGE[c.latest_status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {c.latest_status}
                  </span>
                ) : (
                  <span className="text-gray-400 text-sm">—</span>
                )}
              </td>
              <td className="py-3 px-4 text-gray-500 text-sm">
                {new Date(c.created_at).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
