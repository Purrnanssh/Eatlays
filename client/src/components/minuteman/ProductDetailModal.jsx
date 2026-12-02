import { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, Check, AlertCircle, Sparkles, Package, MapPin } from 'lucide-react';

const formatPrice = (prod) => {
  if (!prod) return '0';
  if (prod.sellingPriceRupees) return prod.sellingPriceRupees;
  // If sellingPrice is stored in paise (e.g. 2000)
  if (prod.sellingPrice >= 100 && Number.isInteger(prod.sellingPrice)) {
    return (prod.sellingPrice / 100).toFixed(2);
  }
  return Number(prod.sellingPrice).toFixed(2);
};

const ProductDetailModal = ({ product, isOpen, onClose, onAddToCart, destinationHubName }) => {
  const [quantity, setQuantity] = useState(1);

  if (!isOpen || !product) return null;

  const availableStock = product.availableStock !== undefined ? product.availableStock : 0;
  const isOutOfStock = availableStock <= 0;
  const isLowStock = availableStock > 0 && availableStock <= (product.lowStockThreshold || 5);
  const maxAllowed = Math.max(1, availableStock);

  const handleIncrement = () => {
    if (quantity < maxAllowed) {
      setQuantity((q) => q + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity((q) => q - 1);
    }
  };

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, quantity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-[#101710] border border-[#263323] rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative text-[#F5F7F2] max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-[#151F15]/80 hover:bg-[#151F15] border border-[#263323] text-[#929B90] hover:text-[#F5F7F2] transition"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Product Image & Badges */}
          <div className="relative aspect-video sm:aspect-[4/3] rounded-2xl overflow-hidden bg-[#151F15] border border-[#263323] flex items-center justify-center">
            <img
              src={product.image || 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600'}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600';
              }}
            />

            {/* Stock Badge */}
            <div className="absolute top-3 left-3">
              {isOutOfStock ? (
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-[#FF5555] text-white shadow-lg">
                  Out of Stock
                </span>
              ) : isLowStock ? (
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-[#FFB547] text-[#050705] shadow-lg">
                  Only {availableStock} Left
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-[#151F15]/95 text-[#8FFF00] border border-[#8FFF00]/50 backdrop-blur-md shadow-lg">
                  In Stock ({availableStock})
                </span>
              )}
            </div>

            {/* Hub indicator */}
            {destinationHubName && (
              <div className="absolute bottom-3 left-3 bg-[#050705]/90 border border-[#263323] px-2.5 py-1 rounded-xl text-[10px] text-[#B1B9AF] flex items-center gap-1.5 backdrop-blur-md">
                <MapPin className="w-3 h-3 text-[#8FFF00]" />
                <span>Stock at {destinationHubName}</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8FFF00] bg-[#151F15] px-2.5 py-1 rounded-lg border border-[#8FFF00]/20">
                {product.categoryId?.name || 'Hostel Essential'}
              </span>
              {product.brand && (
                <span className="text-xs font-semibold text-[#929B90]">
                  Brand: <strong className="text-[#F5F7F2]">{product.brand}</strong>
                </span>
              )}
            </div>

            <h2 className="font-display font-black text-2xl text-[#F5F7F2] leading-tight">
              {product.name}
            </h2>

            {product.packageSize && (
              <p className="text-xs text-[#929B90] flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#8FFF00]" />
                <span>Package Size: <strong className="text-[#F5F7F2]">{product.packageSize}</strong></span>
                {product.unit && <span className="text-[#929B90]">({product.unit})</span>}
              </p>
            )}

            <p className="text-xs text-[#B1B9AF] leading-relaxed">
              {product.description || 'Pre-packaged campus snack and personal care essential for hostel room delivery.'}
            </p>
          </div>

          {/* Price & Quantity Bar */}
          <div className="pt-4 border-t border-[#263323] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#929B90] block">Price</span>
              <div className="flex items-baseline gap-1">
                <span className="font-display font-black text-3xl text-[#8FFF00]">
                  ₹{formatPrice(product)}
                </span>
                <span className="text-xs text-[#929B90]">/ {product.unit || 'unit'}</span>
              </div>
            </div>

            {/* Quantity Selector */}
            {!isOutOfStock ? (
              <div className="flex items-center gap-3 bg-[#151F15] border border-[#263323] rounded-2xl px-3 py-1.5">
                <button
                  type="button"
                  onClick={handleDecrement}
                  disabled={quantity <= 1}
                  className="p-1.5 rounded-lg text-[#929B90] hover:text-[#FF5555] disabled:opacity-30 disabled:cursor-not-allowed transition"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono font-black text-base px-2 text-[#F5F7F2] min-w-[28px] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  disabled={quantity >= maxAllowed}
                  className="p-1.5 rounded-lg text-[#929B90] hover:text-[#8FFF00] disabled:opacity-30 disabled:cursor-not-allowed transition"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <span className="text-xs font-bold text-[#FF5555]">Currently Unavailable</span>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-6 bg-[#050705] border-t border-[#263323] flex items-center justify-between gap-4">
          <div className="text-xs text-[#929B90]">
            {!isOutOfStock ? (
              <span>Subtotal: <strong className="text-[#8FFF00] font-mono text-sm">₹{(Number(formatPrice(product)) * quantity).toFixed(2)}</strong></span>
            ) : (
              <span>Restock arriving soon</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock}
            className="btn-lime px-6 py-3 rounded-xl font-black text-xs flex items-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 transition-transform"
          >
            <ShoppingBag className="w-4 h-4" />
            {isOutOfStock ? 'Out of Stock' : `Add ${quantity} to Bag`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailModal;
