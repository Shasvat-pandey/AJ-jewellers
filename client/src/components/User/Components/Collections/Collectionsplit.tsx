import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import bridalVault from "../../../../assets/promos/bridal-vault.jpg";
import everydayGold from "../../../../assets/promos/everyday-gold.jpg";

const panels = [
  {
    subtitle: "HERITAGE BRIDAL ARCHIVE",
    title: "Bridal Vault",
    description:
      "Complete sets for the wedding day — haar, jhumka, maang tikka and kada.",
    image: bridalVault,
    href: "/bridal-vault",
    textTone: "light" as const,
  },
  {
    subtitle: "TIMELESS EVERYDAY LUXURY",
    title: "Everyday Silver & Gold",
    description: "Featherlight chains, earrings and studs made to never come off.",
    image: everydayGold,
    href: "/everyday-silver-gold",
    textTone: "dark" as const,
  },
];

export default function CollectionSplit() {
  return (
    <section className="flex flex-col md:flex-row w-full border-t border-[#C9A24B]/20">
      {panels.map((panel) => (
        <div
          key={panel.title}
          className="relative flex-1 overflow-hidden min-h-[440px] sm:min-h-[480px] md:min-h-[520px] lg:min-h-[580px] flex flex-col justify-end"
        >
          {/* Background Image - Stable, no unwanted full-card hover zoom */}
          <img
            src={panel.image}
            alt={panel.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          />

          {/* Luxury Scrim Gradient Overlay for Text Readability */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                panel.textTone === "light"
                  ? "linear-gradient(180deg, rgba(20,5,9,0.08) 0%, rgba(20,5,9,0.4) 45%, rgba(15,4,7,0.92) 100%)"
                  : "linear-gradient(180deg, rgba(253,251,244,0.1) 0%, rgba(253,251,244,0.5) 45%, rgba(253,251,244,0.96) 100%)",
            }}
          />

          {/* Content Box */}
          <div className="relative z-10 p-6 sm:p-8 md:p-10 lg:p-14 flex flex-col justify-end">
            {/* Eyebrow Subtitle */}
            <p
              className={`font-jost text-[10px] md:text-xs tracking-[0.24em] uppercase font-semibold mb-2 sm:mb-3 ${
                panel.textTone === "light" ? "text-[#C9A24B]" : "text-[#9B783E]"
              }`}
            >
              {panel.subtitle}
            </p>

            {/* Title */}
            <h3
              className={`font-cormorant text-3xl sm:text-4xl md:text-4xl lg:text-5xl font-normal mb-3 md:mb-4 tracking-tight ${
                panel.textTone === "light" ? "text-[#F3E9D8]" : "text-[#3B0E17]"
              }`}
            >
              {panel.title}
            </h3>

            {/* Description */}
            <p
              className={`font-jost text-sm md:text-base mb-6 md:mb-8 max-w-[36ch] leading-relaxed ${
                panel.textTone === "light"
                  ? "text-[#E7C9B8]/95"
                  : "text-[#4A3A30]/95"
              }`}
            >
              {panel.description}
            </p>

            {/* The DISCOVER button: Hover wave transition triggers ONLY on this button */}
            <Link
              to={panel.href}
              onClick={() => window.scrollTo(0, 0)}
              className={`btn-wave-gold group/btn inline-flex items-center gap-3 self-start font-jost text-xs md:text-sm tracking-[0.18em] uppercase border border-[#C9A24B] px-7 py-3.5 md:px-8 md:py-4 transition-all duration-300 font-semibold shadow-md cursor-pointer ${
                panel.textTone === "light"
                  ? "bg-[#140509]/50 backdrop-blur-xs text-[#F3E9D8]"
                  : "bg-[#FDFBF4]/80 backdrop-blur-xs text-[#3B0E17]"
              }`}
            >
              <span>DISCOVER</span>
              <FaArrowRight
                size={12}
                className="transition-transform duration-300 group-hover/btn:translate-x-1"
              />
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}
