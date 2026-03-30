import type { Product } from "../types";

interface Props {
  products: Product[];
  selected: string[];
  onChange: (selected: string[]) => void;
  disabled?: boolean;
}

export default function ProductSelector({
  products,
  selected,
  onChange,
  disabled,
}: Props) {
  const toggle = (id: string) => {
    if (disabled) return;
    if (selected.includes(id)) {
      onChange(selected.filter((p) => p !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {products.map((product) => {
        const isSelected = selected.includes(product.id);
        return (
          <button
            key={product.id}
            type="button"
            onClick={() => toggle(product.id)}
            disabled={disabled}
            className={`p-4 rounded-lg border-2 text-left transition-all ${
              isSelected
                ? "border-navy-700 bg-navy-50 text-navy-700"
                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
            } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <div className="font-medium text-sm">{product.name}</div>
            <div className="text-xs mt-1 text-gray-400">{product.id}</div>
          </button>
        );
      })}
    </div>
  );
}
