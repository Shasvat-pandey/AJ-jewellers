import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { useToast } from "../../../../components/Common/context/ToastContext";
import ProductImage from "../../Components/Product/ProductImage";
import { getImageUrl as resolveImageUrl } from "../../../../utils/imageUrl";
import { getWishlistItems, saveWishlistItems } from "../../../../utils/wishlist";
import { API_URL } from "../../../../utils/api";

interface CategoryItemCardProps {
  item: any;
  isWishlisted: boolean;
  finalPrice: number;
  formatINR: (amount: number) => string;
  onToggleWishlist: (e: React.MouseEvent, id: string) => void;
  onAddToCart: (e: React.MouseEvent, item: any, finalPrice: number) => void;
}

/**
 * CategoryItemCard with interactive image slideshow on hover or touch.
 * Remains completely stable at index 0 when idle/passive.
 */
function CategoryItemCard({
  item,
  isWishlisted,
  finalPrice,
  formatINR,
  onToggleWishlist,
  onAddToCart,
}: CategoryItemCardProps) {
  const images = Array.isArray(item.images) && item.images.length > 0
    ? item.images
    : (item.image ? [item.image] : []);

  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);

  // Transition only when user hovers or touches item; otherwise stays 100% stable at index 0
  useEffect(() => {
    if (!isInteracting || images.length <= 1) {
      setActiveImgIndex(0);
      return;
    }

    let intervalId: any = null;
    const timeoutId = setTimeout(() => {
      setActiveImgIndex((prev) => (prev + 1) % images.length);

      intervalId = setInterval(() => {
        setActiveImgIndex((prev) => (prev + 1) % images.length);
      }, 1800);
    }, 700);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isInteracting, images.length]);

  return (
    <Link
      to={`/products/${item._id}`}
      onClick={() => window.scrollTo(0, 0)}
      className="group cursor-pointer flex flex-col"
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => {
        setIsInteracting(false);
        setActiveImgIndex(0);
      }}
      onTouchStart={() => setIsInteracting(true)}
      onTouchEnd={() => {
        setIsInteracting(false);
        setActiveImgIndex(0);
      }}
      onTouchCancel={() => {
        setIsInteracting(false);
        setActiveImgIndex(0);
      }}
    >
      {/* Image Box — fixed square well, photo never stretched/cropped */}
      <div className="relative mb-4 md:mb-5 overflow-hidden rounded-sm bg-[#4A0E1B]/5">
        {/* Stacked Silky Crossfade Image Layers (Zero White Flash) */}
        <div className="relative aspect-square w-full overflow-hidden">
          {images.map((img: any, idx: number) => {
            const isActive = activeImgIndex === idx;
            return (
              <div
                key={idx}
                className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                  isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                <ProductImage
                  image={img}
                  alt={`${item.name} — view ${idx + 1}`}
                  ratio="square"
                  imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
            );
          })}
        </div>

        {/* Subtle Slide Indicator Dots (Only visible during hover/touch interaction) */}
        {images.length > 1 && (
          <div
            className={`absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20 bg-black/30 backdrop-blur-xs px-2 py-0.5 rounded-full pointer-events-none transition-opacity duration-300 ${
              isInteracting ? "opacity-100" : "opacity-0"
            }`}
          >
            {images.map((_: any, idx: number) => (
              <span
                key={idx}
                className={`transition-all duration-300 rounded-full ${
                  activeImgIndex === idx
                    ? "w-3 h-1 bg-[#C9A24B] shadow-[0_0_6px_rgba(201,162,75,0.7)]"
                    : "w-1 h-1 bg-white/50"
                }`}
              />
            ))}
          </div>
        )}

        {item.status === "Low Stock" && (
          <div className="absolute top-0 left-0 bg-orange-100 text-orange-800 font-jost text-[8px] md:text-[10px] tracking-[0.2em] px-2 py-1 md:px-3 md:py-1.5 uppercase z-20">
            Low Stock
          </div>
        )}

        <button
          onClick={(e) => onToggleWishlist(e, item._id)}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2 right-2 md:top-3 md:right-3 bg-white/90 p-1.5 md:p-2 rounded-full text-[#4A0E1B] hover:text-[#C9A24B] hover:bg-white transition-colors z-20 shadow-sm"
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            fill={isWishlisted ? "currentColor" : "none"}
            className={isWishlisted ? "text-[#4A0E1B]" : "md:w-5 md:h-5"}
          />
        </button>
      </div>

      {/* Details Box */}
      <div className="flex justify-between items-start gap-2">
        <div className="flex flex-col">
          <h3 className="font-cormorant text-base md:text-xl text-[#4A0E1B] mb-1 leading-tight pr-2 truncate">
            {item.name}
          </h3>
          <p className="font-jost text-[11px] md:text-sm text-[#7A6A5C]">
            ₹{formatINR(finalPrice)}
          </p>
        </div>

        {/* ADD TO BAG BUTTON */}
        <button
          onClick={(e) => onAddToCart(e, item, finalPrice)}
          className="btn-wave-gold flex items-center gap-1.5 text-[#4A0E1B] transition-colors mt-0.5 md:mt-1 shrink-0 bg-[#C9A24B]/10 px-3 py-1.5 rounded-sm cursor-pointer"
        >
          <ShoppingBag size={14} strokeWidth={1.5} className="md:w-4 md:h-4" />
          <span className="font-jost text-[9px] md:text-xs tracking-[0.15em] uppercase font-medium">
            Add
          </span>
        </button>
      </div>
    </Link>
  );
}

export default function CategoryDetailPage() {
  const { categoryId } = useParams();
  const { showToast } = useToast();
  
  const [items, setItems] = useState<any[]>([]);
  const [marketRates, setMarketRates] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // --- WISHLIST STATE ---
  const [wishlisted, setWishlisted] = useState<Set<string>>(new Set());

  // --- FILTER STATE ---
  const [priceRange, setPriceRange] = useState<string>("all");
  const [selectedPurity, setSelectedPurity] = useState<string>("all");
  const [selectedOccasion, setSelectedOccasion] = useState<string>("all");

  // --- FETCH REAL PRODUCTS & MARKET RATES ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        // 1. Fetch Live Market Rates for dynamic pricing
        const settingsRes = await fetch(`${API_URL}/settings`, { credentials: 'include' });
        const settingsData = await settingsRes.json();
        if (settingsData.success) {
          setMarketRates(settingsData.data.marketRates);
        }

        // 2. Fetch Products
        const response = await fetch(`${API_URL}/products`, { credentials: 'include' });
        const data = await response.json();
        
        if (data.success) {
          const filteredProducts = data.data.filter(
            (p: any) => p.category.toLowerCase() === categoryId?.replace(/-/g, ' ').toLowerCase()
          );
          setItems(filteredProducts);
        }

        // 3. Load Wishlist from Local Storage
        const savedIds = getWishlistItems();
        setWishlisted(new Set(savedIds));

      } catch (error) {
        console.error("Error fetching products:", error);
        showToast("Failed to load products.", "error");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [categoryId]);

  // --- DYNAMIC PRICING ENGINE ---
  const calculatePrice = (item: any) => {
    if (!marketRates || !item) return 0;

    let metalRate = 0;
    if (item.purity === "24K Gold") metalRate = marketRates.rate24k;
    else if (item.purity === "22K Gold") metalRate = marketRates.rate22k;
    else if (item.purity === "18K Gold") metalRate = marketRates.rate18k;
    else if (item.purity === "Silver (925)") metalRate = marketRates.silver;

    const metalValue = metalRate * (Number(item.weight) || 0);
    const diamondValue = Number(item.diamondValue) || 0;
    const makingChargesAmt = metalValue * ((Number(item.makingCharges) || 0) / 100);
    
    const preGstTotal = metalValue + diamondValue + makingChargesAmt;
    const gstPercent = item.gst !== undefined && item.gst !== null ? Number(item.gst) : 3;
    const gstAmount = preGstTotal * (gstPercent / 100);
    
    return preGstTotal + gstAmount;
  };

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Centralised resolver: handles legacy string URLs + new variant objects
  const getImageUrl = (entry: any) => resolveImageUrl(entry);

  // --- WISHLIST TOGGLE (Syncs to Local Storage) ---
  const toggleWishlist = (e: React.MouseEvent, id: string) => {
    e.preventDefault(); 
    e.stopPropagation();
    
    const savedIds = getWishlistItems();
    
    if (wishlisted.has(id)) {
      setWishlisted((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      const updatedIds = savedIds.filter((savedId: string) => savedId !== id);
      saveWishlistItems(updatedIds);
      showToast("Removed from wishlist", "success");
    } else {
      setWishlisted((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      savedIds.push(id);
      saveWishlistItems(savedIds);
      showToast("Added to wishlist!", "success");
    }
  };

  // --- ADD TO CART FUNCTION ---
  const handleAddToCart = (e: React.MouseEvent, product: any, finalPrice: number) => {
    e.preventDefault(); 
    e.stopPropagation();

    const cartItem = {
      _id: product._id,
      name: product.name,
      specs: `${product.purity} / ${product.weight}g`,
      price: finalPrice, 
      image: getImageUrl(product.images[0]),
      quantity: 1,
    };

    const existingCart = JSON.parse(localStorage.getItem("aj_cart") || "[]");
    
    const existingItemIndex = existingCart.findIndex((item: any) => item._id === cartItem._id);
    if (existingItemIndex >= 0) {
      existingCart[existingItemIndex].quantity += 1;
    } else {
      existingCart.push(cartItem);
    }

    localStorage.setItem("aj_cart", JSON.stringify(existingCart));
    showToast(`${product.name} added to bag!`, "success");
  };

  const title = categoryId
    ? categoryId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    : "Collection";

  if (isLoading) {
    return <div className="min-h-screen pt-36 text-center text-[#7A6A5C] font-jost animate-pulse">Loading collection...</div>;
  }

  // --- FILTER ITEMS ---
  const filteredItems = items.filter(item => {
    const finalPrice = calculatePrice(item);
    
    // Purity Filter
    if (selectedPurity !== "all" && item.purity !== selectedPurity) return false;
    
    // Occasion Filter
    if (selectedOccasion !== "all") {
      const occ = selectedOccasion.toLowerCase();
      const col = (item.productCollection || "").toLowerCase();
      const cat = (item.category || "").toLowerCase();
      if (occ === "bridal" && !col.includes("bridal") && !cat.includes("bridal")) return false;
      if (occ === "everyday" && !col.includes("everyday") && !cat.includes("everyday")) return false;
      if (occ === "party" && !col.includes("party") && !cat.includes("party")) return false;
    }

    // Price Range Filter
    if (priceRange !== "all") {
      if (priceRange === "under-50k" && finalPrice > 50000) return false;
      if (priceRange === "50k-1L" && (finalPrice < 50000 || finalPrice > 100000)) return false;
      if (priceRange === "over-1L" && finalPrice < 100000) return false;
    }

    return true;
  });

  return (
    <section className="bg-[#FDFBF4] min-h-screen pt-28 md:pt-36 pb-24 px-4 sm:px-6 md:px-12 lg:px-20">
      
      {/* --- HEADER SECTION --- */}
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
        <p className="font-jost text-[9px] md:text-[10px] tracking-[0.24em] text-[#C9A24B] uppercase mb-3">
          Collection
        </p>
        <h1 className="font-cormorant text-4xl md:text-5xl lg:text-6xl text-[#4A0E1B] mb-4">
          {title}
        </h1>
      </div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-[#C9A24B]/20 pb-4 mb-8 md:mb-10 max-w-5xl mx-auto gap-4">
        <span className="font-jost text-[10px] md:text-xs tracking-[0.16em] text-[#7A6A5C] uppercase whitespace-nowrap">
          {filteredItems.length} Pieces
        </span>
        
        {/* --- FILTERS --- */}
        <div className="flex flex-wrap gap-3">
          <select 
            value={priceRange} 
            onChange={(e) => setPriceRange(e.target.value)}
            className="font-jost text-xs md:text-sm bg-transparent border border-[#EAE3D5] text-[#4A0E1B] py-1.5 px-3 focus:outline-none focus:border-[#C9A24B]"
          >
            <option value="all">Price Range</option>
            <option value="under-50k">Under ₹50,000</option>
            <option value="50k-1L">₹50,000 - ₹1,00,000</option>
            <option value="over-1L">Over ₹1,00,000</option>
          </select>

          <select 
            value={selectedPurity} 
            onChange={(e) => setSelectedPurity(e.target.value)}
            className="font-jost text-xs md:text-sm bg-transparent border border-[#EAE3D5] text-[#4A0E1B] py-1.5 px-3 focus:outline-none focus:border-[#C9A24B]"
          >
            <option value="all">Purity</option>
            <option value="18K Gold">18K Gold</option>
            <option value="22K Gold">22K Gold</option>
            <option value="24K Gold">24K Gold</option>
            <option value="Silver (925)">Silver</option>
          </select>

          <select 
            value={selectedOccasion} 
            onChange={(e) => setSelectedOccasion(e.target.value)}
            className="font-jost text-xs md:text-sm bg-transparent border border-[#EAE3D5] text-[#4A0E1B] py-1.5 px-3 focus:outline-none focus:border-[#C9A24B]"
          >
            <option value="all">Occasion</option>
            <option value="bridal">Bridal</option>
            <option value="everyday">Casual / Everyday</option>
            <option value="party">Party / Festive</option>
          </select>
        </div>
      </div>

      {/* --- PRODUCT GRID --- */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-10 text-[#7A6A5C] font-jost">
          No pieces currently available in this collection matching your filters.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-10 md:gap-x-8 md:gap-y-14 max-w-5xl mx-auto">
          {filteredItems.map((item) => {
            const isWishlisted = wishlisted.has(item._id);
            const finalPrice = calculatePrice(item);

            return (
              <CategoryItemCard
                key={item._id}
                item={item}
                isWishlisted={isWishlisted}
                finalPrice={finalPrice}
                formatINR={formatINR}
                onToggleWishlist={toggleWishlist}
                onAddToCart={handleAddToCart}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
