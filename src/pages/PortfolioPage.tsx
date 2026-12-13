import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Film,
  Grid,
  Image as ImageIcon,
  Layers,
  Play,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { PINTEREST_AI_MODELS } from "../components/PinterestAiModelPromptHub";
import type { KombinBroadcastEntry, VerifiedKombinItem } from "../components/VerifiedKombinShowcase";
import { AI_MODELS } from "../data/models";
import { MOODBOARD_CARDS } from "../data/moodboard";
import { VERTICAL_CLIPS } from "../data/verticalClips";
import { GuzelAiFooter } from "../components/GuzelAiFooter";
import type { TranslationSchema } from "../i18n/translations";

export interface PortfolioPinItem {
  id: string;
  type: "video" | "photo";
  category: "kadin" | "erkek" | "luks" | "moodboard" | "manken";
  categoryLabel: string;
  title: string;
  subtitle?: string;
  mediaUrl: string;
  posterUrl?: string;
  secondaryPhotoUrl?: string;
  modelName?: string;
  publishedAt?: string;
  totalPrice?: string;
  pinterestUrl?: string;
  externalUrl?: string;
  aspectClass?: string;
  isDailyShowcase?: boolean;
  items?: VerifiedKombinItem[];
}

interface FlowClipFeedEntry {
  id: string;
  modelName?: string;
  title: string;
  location?: string;
  category?: string;
  videoUrl: string;
  posterUrl?: string;
  storeUrl?: string;
  brandBadge?: string;
  updatedAt?: string;
}

interface PortfolioPageProps {
  t: TranslationSchema;
  onNavigateHome: () => void;
  onOpenContactModal: () => void;
}

const FILTER_TABS = [
  { id: "all", label: "Tümü (Foto & Video)" },
  { id: "video", label: "🎬 Videolar (9:16 Reels)" },
  { id: "photo", label: "📸 Fotoğraf & Lookbook" },
  { id: "kadin", label: "👗 Kadın Kombin" },
  { id: "erkek", label: "🤵 Erkek Kombin" },
  { id: "luks", label: "💎 Lüks Yaşam & Mücevher" },
  { id: "moodboard", label: "🏛️ Mimari & Moodboard" },
] as const;

export const PortfolioPage: React.FC<PortfolioPageProps> = ({
  t,
  onNavigateHome,
  onOpenContactModal,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [dailyPins, setDailyPins] = useState<PortfolioPinItem[]>([]);
  const [kombinPins, setKombinPins] = useState<PortfolioPinItem[]>([]);
  const [flowVideoPins, setFlowVideoPins] = useState<PortfolioPinItem[]>([]);
  const [selectedPin, setSelectedPin] = useState<PortfolioPinItem | null>(null);
  const [hoveredVideoId, setHoveredVideoId] = useState<string | null>(null);
  const [modalMuted, setModalMuted] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load live dynamic feeds (/data/portfolio_feed.json, /data/kombin_feed.json, /clips/flow_clips_feed.json)
  useEffect(() => {
    let cancelled = false;

    fetch(`/data/portfolio_feed.json?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.items)) return;
        setDailyPins(data.items);
      })
      .catch(() => {});

    fetch(`/data/kombin_feed.json?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const list: KombinBroadcastEntry[] = [];
        if (data.latest) list.push(data.latest);
        if (Array.isArray(data.broadcasts)) {
          for (const b of data.broadcasts) {
            if (!list.some((x) => x.id === b.id)) list.push(b);
          }
        }
        const mapped: PortfolioPinItem[] = [];
        list.forEach((entry, idx) => {
          const seg = (entry.gender_group || "").toLowerCase();
          const cat: PortfolioPinItem["category"] = seg.includes("erkek") && !seg.includes("kadin") ? "erkek" : "kadin";
          const catLabel = cat === "erkek" ? "Erkek Kombin • Lookbook" : "Kadın Kombin • Lookbook";
          const img = entry.pinterest_collage_url || entry.model_photo_url || entry.collage_url || "/data/latest_kombin_collage.jpg";

          // If latest entry has an active video, expose BOTH the 9:16 Reel video card and the Lookbook photo card
          if (idx === 0 && entry.video_url) {
            mapped.push({
              id: `${entry.id}_video`,
              type: "video",
              category: cat,
              categoryLabel: "Günün 9:16 Kombin Reels Videosu",
              title: entry.title,
              subtitle: entry.viral_hook || entry.segment_label,
              mediaUrl: entry.video_url,
              posterUrl: img,
              secondaryPhotoUrl: entry.collage_url,
              modelName: entry.collection_badge || "GuzelAI Atelier",
              publishedAt: entry.published_at,
              totalPrice: entry.total_price_str,
              pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
              isDailyShowcase: true,
              items: entry.items,
            });
          }

          mapped.push({
            id: entry.id || `kombin_${idx}`,
            type: "photo",
            category: cat,
            categoryLabel: idx === 0 ? "Günün Yeni Kombin Panosu" : catLabel,
            title: entry.title,
            subtitle: entry.viral_hook || entry.segment_label,
            mediaUrl: img,
            secondaryPhotoUrl: entry.collage_url,
            modelName: entry.segment_label || "GuzelAI Atelier",
            publishedAt: entry.published_at,
            totalPrice: entry.total_price_str,
            pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
            isDailyShowcase: idx === 0,
            items: entry.items,
          });
        });
        setKombinPins(mapped);
      })
      .catch(() => {});

    fetch(`/clips/flow_clips_feed.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((rows: FlowClipFeedEntry[] | null) => {
        if (cancelled || !Array.isArray(rows)) return;
        const mapped: PortfolioPinItem[] = rows.map((clip) => ({
          id: clip.id,
          type: "video",
          category: "luks",
          categoryLabel: "9:16 Sinematik Reels",
          title: clip.title,
          subtitle: clip.location || clip.brandBadge,
          mediaUrl: clip.videoUrl,
          posterUrl: clip.posterUrl,
          modelName: clip.modelName ? `${clip.modelName} • GuzelAI` : "GuzelAI Cinema",
          publishedAt: clip.updatedAt ? clip.updatedAt.slice(0, 10) : undefined,
          pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
          externalUrl: clip.storeUrl,
        }));
        setFlowVideoPins(mapped);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Merge all static + live photos and videos into one deduplicated Pinterest Masonry stream
  const allPortfolioItems = useMemo<PortfolioPinItem[]>(() => {
    const seenIds = new Set<string>();
    const seenMedia = new Set<string>();
    const out: PortfolioPinItem[] = [];

    const pushUnique = (item: PortfolioPinItem) => {
      if (!item.mediaUrl) return;
      const key = `${item.type}:${item.mediaUrl}`;
      if (seenIds.has(item.id) || (seenMedia.has(key) && !item.isDailyShowcase)) return;
      seenIds.add(item.id);
      seenMedia.add(key);
      out.push(item);
    };

    // 1. Live daily portfolio items (newest daily Desktop\guzel photo + video uploads)
    dailyPins.forEach(pushUnique);

    // 2. Live verified kombin broadcasts (latest photo + video + preverified outfits)
    kombinPins.forEach(pushUnique);

    // 3. Curated 9:16 Luxury Cinema Video Clips
    VERTICAL_CLIPS.forEach((vc) => {
      if (!vc.videoSrc) return;
      pushUnique({
        id: vc.id,
        type: "video",
        category: vc.category === "fashion" || vc.category === "sneakers" ? "kadin" : "luks",
        categoryLabel: vc.categoryLabel || "9:16 Editoryal Video",
        title: vc.title,
        subtitle: vc.hookText,
        mediaUrl: vc.videoSrc,
        posterUrl: vc.posterImage,
        modelName: vc.modelName,
        pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
      });
    });

    // 4. Interleave Flow 9:16 Reels Videos & Editorial AI Fashion Photos so the masonry grid feels dynamic like Pinterest
    const staticPhotos: PortfolioPinItem[] = [
      ...PINTEREST_AI_MODELS.map((pm) => ({
        id: pm.id,
        type: "photo" as const,
        category: (pm.category === "erkek" ? "erkek" : "kadin") as PortfolioPinItem["category"],
        categoryLabel: pm.styleTag || pm.categoryLabel,
        title: pm.title,
        subtitle: pm.reversePromptTrSummary,
        mediaUrl: pm.imageUrl,
        modelName: "GuzelAI Editorial Lookbook",
        pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
      })),
      ...AI_MODELS.map((m) => ({
        id: `model_${m.id}`,
        type: "photo" as const,
        category: "manken" as const,
        categoryLabel: m.badge || "GuzelAI Resmi AI Karakteri",
        title: `${m.name} — ${m.title}`,
        subtitle: m.bio,
        mediaUrl: m.fullBodyImage || m.avatar,
        modelName: `${m.name} • guzelai.com`,
        pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
      })),
      ...MOODBOARD_CARDS.map((mb) => ({
        id: `mood_${mb.id}`,
        type: "photo" as const,
        category: "moodboard" as const,
        categoryLabel: mb.badge || "Editoryal Moodboard",
        title: mb.title,
        subtitle: mb.subtitle,
        mediaUrl: mb.image,
        modelName: mb.cameraSettings,
        pinterestUrl: "https://tr.pinterest.com/guzelaicom/",
      })),
    ];

    const maxLen = Math.max(flowVideoPins.length, staticPhotos.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < staticPhotos.length) pushUnique(staticPhotos[i]);
      if (i < flowVideoPins.length) pushUnique(flowVideoPins[i]);
      if (i + 1 < staticPhotos.length && i % 2 === 0) {
        // Keep natural photo/video balance
      }
    }

    return out;
  }, [dailyPins, kombinPins, flowVideoPins]);

  // Deep-link support: ?item=<id> or ?pin=<id> opens that exact Pin automatically when arriving from Pinterest / social media
  useEffect(() => {
    if (!allPortfolioItems.length) return;
    const params = new URLSearchParams(window.location.search);
    const hashQueryIdx = window.location.hash.indexOf("?");
    const hashParams =
      hashQueryIdx >= 0 ? new URLSearchParams(window.location.hash.slice(hashQueryIdx)) : null;
    const targetId =
      params.get("item") ||
      params.get("pin") ||
      hashParams?.get("item") ||
      hashParams?.get("pin");
    if (!targetId) return;

    const exact =
      allPortfolioItems.find((p) => p.id === targetId || p.id.startsWith(targetId)) || null;
    if (exact) {
      setSelectedPin(exact);
    }
  }, [allPortfolioItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPortfolioItems.filter((item) => {
      if (activeFilter === "video" && item.type !== "video") return false;
      if (activeFilter === "photo" && item.type !== "photo") return false;
      if (
        activeFilter !== "all" &&
        activeFilter !== "video" &&
        activeFilter !== "photo" &&
        item.category !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || "").toLowerCase().includes(q) ||
        (item.categoryLabel || "").toLowerCase().includes(q) ||
        (item.modelName || "").toLowerCase().includes(q)
      );
    });
  }, [allPortfolioItems, activeFilter, searchQuery]);

  const totalVideos = useMemo(
    () => allPortfolioItems.filter((i) => i.type === "video").length,
    [allPortfolioItems]
  );
  const totalPhotos = useMemo(
    () => allPortfolioItems.filter((i) => i.type === "photo").length,
    [allPortfolioItems]
  );

  const handleCopyShareLink = (pin: PortfolioPinItem) => {
    const shareUrl = `https://guzelai.com/portfolyo?item=${encodeURIComponent(pin.id)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedId(pin.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#111114]">
      {/* Luxury Editorial Hero Strip */}
      <section className="relative overflow-hidden bg-[#0E0E11] text-[#FAF8F5] border-b border-[#C69E52]/25">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, rgba(198,158,82,0.35), transparent 48%), radial-gradient(circle at 82% 30%, rgba(230,90,127,0.22), transparent 45%)",
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold text-[#FAF8F5] border border-white/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C69E52]" />
              <span>3D Dünya & Ana Sayfaya Dön</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://tr.pinterest.com/guzelaicom/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E60023] hover:bg-[#cc001f] text-white text-xs font-extrabold tracking-tight shadow-sm transition"
              >
                <span>Pinterest @guzelaicom</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://t.me/guzelaibot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-[#FAF8F5] text-xs font-bold border border-white/15 transition"
              >
                <span>Telegram Kanalı</span>
                <ExternalLink className="w-3 h-3 text-[#C69E52]" />
              </a>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C69E52]/15 border border-[#C69E52]/40 text-[#E8CFA0] text-[11px] font-extrabold tracking-[0.16em] uppercase mb-3">
                <Sparkles className="w-3.5 h-3.5 text-[#C69E52]" />
                <span>GUZELAI ATELIER • PINTEREST EDİTORYAL ARŞİV & PORTFOLYO</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-black tracking-tight text-[#FAF8F5] leading-[1.12]">
                Fotoğraf, Kombin & 9:16 Sinema Portfolyosu
              </h1>
              <p className="text-sm sm:text-base text-[#FAF8F5]/75 mt-3 leading-relaxed max-w-2xl">
                Günlük yayınlanan doğrulanmış kombin panoları, Old Money & Quiet Luxury lookbook
                çekimleri ve 9:16 dikey moda videolarımızın tamamı tek bir kürasyon vitrininde.
              </p>
            </div>

            {/* Live Portfolio Counters */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="px-4 py-3 rounded-2xl bg-white/6 border border-white/10 backdrop-blur-md text-center min-w-[96px]">
                <div className="text-xl sm:text-2xl font-black text-[#E8CFA0]">
                  {allPortfolioItems.length}
                </div>
                <div className="text-[11px] text-white/65 font-semibold">Toplam Eser</div>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/6 border border-white/10 backdrop-blur-md text-center min-w-[96px]">
                <div className="text-xl sm:text-2xl font-black text-[#E65A7F]">{totalVideos}</div>
                <div className="text-[11px] text-white/65 font-semibold">9:16 Video</div>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/6 border border-white/10 backdrop-blur-md text-center min-w-[96px]">
                <div className="text-xl sm:text-2xl font-black text-emerald-400">{totalPhotos}</div>
                <div className="text-[11px] text-white/65 font-semibold">Foto & Kombin</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Pinterest Search & Filter Bar */}
      <div className="sticky top-20 z-30 bg-[#FAF8F5]/95 backdrop-blur-xl border-b border-[#111114]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all ${
                    active
                      ? "bg-[#111114] text-[#FAF8F5] shadow-sm"
                      : "bg-white hover:bg-[#111114]/5 text-[#111114]/75 border border-[#111114]/10"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Pinterest-style Instant Search */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#111114]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kombin, stil, video veya manken ara..."
              className="w-full pl-9 pr-8 py-2 rounded-full bg-white border border-[#111114]/12 text-xs font-semibold text-[#111114] placeholder:text-[#111114]/45 focus:outline-none focus:border-[#111114]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#111114]/45 hover:text-[#111114]"
                aria-label="Aramayı temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Pinterest Masonry Feed */}
      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-8">
        {filteredItems.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-[#111114]/10">
            <Grid className="w-10 h-10 text-[#111114]/30 mx-auto mb-3" />
            <p className="text-base font-bold text-[#111114]">Aramanızla eşleşen içerik bulunamadı.</p>
            <button
              onClick={() => {
                setActiveFilter("all");
                setSearchQuery("");
              }}
              className="mt-4 px-5 py-2 rounded-full bg-[#111114] text-white text-xs font-bold"
            >
              Tüm Portfolyoyu Göster
            </button>
          </div>
        ) : (
          <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
            {filteredItems.map((pin) => {
              const isHovered = hoveredVideoId === pin.id;
              return (
                <article
                  key={pin.id}
                  onClick={() => setSelectedPin(pin)}
                  onMouseEnter={() => pin.type === "video" && setHoveredVideoId(pin.id)}
                  onMouseLeave={() => pin.type === "video" && setHoveredVideoId(null)}
                  className="break-inside-avoid group cursor-pointer rounded-2xl bg-white border border-[#111114]/8 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300"
                >
                  {/* Visual Frame */}
                  <div className="relative w-full overflow-hidden bg-[#141418]">
                    {pin.type === "video" ? (
                      <div className="relative aspect-[9/16] w-full">
                        <video
                          src={pin.mediaUrl}
                          poster={pin.posterUrl}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          ref={(el) => {
                            if (!el) return;
                            if (isHovered) {
                              el.play().catch(() => {});
                            } else {
                              el.pause();
                            }
                          }}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                        <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-extrabold flex items-center gap-1 border border-white/15">
                          <Film className="w-3 h-3 text-[#E65A7F]" />
                          <span>9:16 VİDEO</span>
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div
                            className={`w-11 h-11 rounded-full bg-black/65 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-opacity duration-200 ${
                              isHovered ? "opacity-0" : "opacity-95"
                            }`}
                          >
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full">
                        <img
                          src={pin.mediaUrl}
                          alt={pin.title}
                          loading="lazy"
                          className="w-full h-auto object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                        {pin.isDailyShowcase && (
                          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#0E0E11]/85 backdrop-blur-md text-[#E8CFA0] text-[10px] font-extrabold border border-[#C69E52]/40">
                            ★ YENİ KOMBİN
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pinterest-Style Top-Right Hover Save / Share Pill */}
                    <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyShareLink(pin);
                        }}
                        className="p-2 rounded-full bg-white/95 hover:bg-white text-[#111114] shadow-md transition"
                        title="Portfolyo Linkini Kopyala"
                      >
                        {copiedId === pin.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Price or Product Count Badge */}
                    {pin.items && pin.items.length > 0 && (
                      <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#111114] text-[10px] font-extrabold shadow-sm flex items-center gap-1">
                        <ShoppingBag className="w-3 h-3 text-[#E65A7F]" />
                        <span>{pin.items.length} Parça Kombin</span>
                      </div>
                    )}
                  </div>

                  {/* Clean Editorial Caption Footer */}
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A7432] truncate">
                        {pin.categoryLabel}
                      </span>
                      {pin.totalPrice && (
                        <span className="text-[10px] font-black text-[#111114] bg-[#FAF8F5] px-2 py-0.5 rounded-full border border-[#111114]/10 shrink-0">
                          {pin.totalPrice}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs sm:text-[13px] font-extrabold text-[#111114] leading-snug line-clamp-2 group-hover:text-[#E65A7F] transition-colors">
                      {pin.title}
                    </h3>
                    {pin.modelName && (
                      <p className="text-[11px] text-[#111114]/55 font-medium mt-1.5 truncate">
                        {pin.modelName}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Pinterest Pin Detail Lightbox Modal */}
      {selectedPin && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedPin(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-white/15 grid grid-cols-1 md:grid-cols-12 max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Column: Full Vertical Media (Video Player or High-Res Lookbook) */}
            <div className="md:col-span-6 bg-[#0E0E11] flex items-center justify-center relative min-h-[360px] max-h-[85vh]">
              {selectedPin.type === "video" ? (
                <>
                  <video
                    src={selectedPin.mediaUrl}
                    poster={selectedPin.posterUrl}
                    autoPlay
                    loop
                    muted={modalMuted}
                    controls
                    playsInline
                    className="max-h-[82vh] w-auto object-contain"
                  />
                  <button
                    onClick={() => setModalMuted((m) => !m)}
                    className="absolute top-4 left-4 p-2.5 rounded-full bg-black/70 text-white border border-white/20 hover:bg-black"
                    title={modalMuted ? "Sesi Aç" : "Sesi Kapat"}
                  >
                    {modalMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </>
              ) : (
                <img
                  src={selectedPin.mediaUrl}
                  alt={selectedPin.title}
                  className="max-h-[82vh] w-auto object-contain"
                />
              )}
            </div>

            {/* Right Column: Editorial Metadata, Kombin Pieces & Social Links */}
            <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto max-h-[85vh]">
              <div>
                {/* Top Action Header */}
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#111114]/10">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyShareLink(selectedPin)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8F5] hover:bg-[#111114]/8 border border-[#111114]/12 text-xs font-bold text-[#111114] transition"
                    >
                      {copiedId === selectedPin.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Link Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Paylaş</span>
                        </>
                      )}
                    </button>
                    <a
                      href="https://tr.pinterest.com/guzelaicom/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E60023] hover:bg-[#cc001f] text-white text-xs font-extrabold transition"
                    >
                      <span>Pinterest'te Kaydet</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <button
                    onClick={() => setSelectedPin(null)}
                    className="p-2 rounded-full hover:bg-[#111114]/8 text-[#111114]"
                    aria-label="Kapat"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Title & Editorial Story */}
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#9A7432]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C69E52]" />
                    <span>{selectedPin.categoryLabel}</span>
                  </span>
                  <h2 className="text-xl sm:text-2xl font-serif font-black text-[#111114] mt-1.5 leading-snug">
                    {selectedPin.title}
                  </h2>
                  {selectedPin.subtitle && (
                    <p className="text-xs sm:text-sm text-[#111114]/70 mt-2.5 leading-relaxed">
                      {selectedPin.subtitle}
                    </p>
                  )}
                </div>

                {/* Outfit Verified Product Cards (if kombin item) */}
                {selectedPin.items && selectedPin.items.length > 0 && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#111114]">
                        Kombindeki Parçalar ({selectedPin.items.length})
                      </h3>
                      {selectedPin.totalPrice && (
                        <span className="text-xs font-black text-[#E65A7F]">
                          Toplam: {selectedPin.totalPrice}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {selectedPin.items.map((it, i) => (
                        <a
                          key={`${it.sku}_${i}`}
                          href={it.guzelai_url || it.product_url || "#kombinler"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#FAF8F5] hover:bg-[#111114]/5 border border-[#111114]/8 transition group"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold uppercase text-[#9A7432]">
                              {it.category} • {it.brand}
                            </div>
                            <div className="text-xs font-bold text-[#111114] truncate group-hover:text-[#E65A7F]">
                              {it.name || it.full_name}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-black text-[#111114]">{it.price}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#111114]/50 group-hover:text-[#E65A7F]" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Brand Signature */}
              <div className="mt-6 pt-4 border-t border-[#111114]/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#0E0E11] border border-[#C69E52] text-[#FAF8F5] font-serif font-bold flex items-center justify-center text-sm">
                    G
                  </div>
                  <div>
                    <div className="text-xs font-black text-[#111114]">GuzelAI Atelier & Medya</div>
                    <div className="text-[11px] text-[#111114]/55">
                      {selectedPin.modelName || "Resmi Portfolyo Arşivi"}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedPin(null);
                    onOpenContactModal();
                  }}
                  className="px-4 py-2 rounded-full bg-[#111114] hover:bg-[#26262b] text-white text-xs font-bold transition"
                >
                  Marka İş Birliği & İletişim
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <GuzelAiFooter
        t={t}
        onOpenStudio={() => onNavigateHome()}
        onOpenContactModal={onOpenContactModal}
      />
    </div>
  );
};

export default PortfolioPage;
