import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bookmark,
  Camera,
  ChevronRight,
  LogOut,
  MapPin,
  Navigation,
  Search,
  Star,
  Utensils,
} from 'lucide-react';
import { FeaturedMenuShowcase } from './components/FeaturedMenuShowcase';
import { KoreaFoodMap } from './components/KoreaFoodMap';
import { PhotoSharingGallery } from './components/PhotoSharingGallery';
import { RestaurantDetailPanel } from './components/RestaurantDetailPanel';
import {
  CATEGORY_IMAGES,
  CUISINE_CATEGORIES,
  DISTRICT_PRESETS,
  HERO_IMAGE_URL,
} from './data/koreanCuisineCatalog';
import { useKoreanPlaces } from './hooks/useKoreanPlaces';
import {
  auth,
  loadUserFavoriteIds,
  saveUserFavoriteIds,
  signInWithGoogle,
  signOutUser,
  subscribeMenuHighlights,
  subscribePublicReviews,
  subscribeSharedPhotos,
} from './lib/firebase';
import type {
  KoreanCategoryKey,
  KoreanPlace,
  MenuHighlightRecord,
  ReviewRecord,
  SharedPhotoRecord,
} from './types/gastronomy';

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface ExplorerContentProps {
  user: User | null;
  reviews: ReviewRecord[];
  sharedPhotos: SharedPhotoRecord[];
  menuHighlights: MenuHighlightRecord[];
  favoriteIds: string[];
  onToggleFavorite: (placeId: string) => void;
  onSignIn: () => void;
}

const ExplorerContent: React.FC<ExplorerContentProps> = ({
  user,
  reviews,
  sharedPhotos,
  menuHighlights,
  favoriteIds,
  onToggleFavorite,
  onSignIn,
}) => {
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    DISTRICT_PRESETS[0].id,
  );
  const [selectedCategory, setSelectedCategory] = useState<KoreanCategoryKey>('all');
  const [searchInput, setSearchInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<KoreanPlace | null>(null);
  const [detailPlace, setDetailPlace] = useState<KoreanPlace | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadTargetPlace, setUploadTargetPlace] = useState<KoreanPlace | null>(null);
  const [brokenCardImgs, setBrokenCardImgs] = useState<Record<string, boolean>>({});

  const activeDistrict = useMemo(
    () =>
      DISTRICT_PRESETS.find((d) => d.id === selectedDistrictId) ||
      DISTRICT_PRESETS[0],
    [selectedDistrictId],
  );

  const activeCategoryConfig = useMemo(
    () =>
      CUISINE_CATEGORIES.find((c) => c.key === selectedCategory) ||
      CUISINE_CATEGORIES[0],
    [selectedCategory],
  );

  const { places, loading, error, retry, fetchRichPlaceDetails } = useKoreanPlaces({
    districtId: activeDistrict.id,
    centerLat: activeDistrict.center.lat,
    centerLng: activeDistrict.center.lng,
    searchAnchor: activeDistrict.searchAnchor,
    category: selectedCategory,
    queryKeyword: activeCategoryConfig.queryKeyword,
    customSearch: submittedSearch,
  });

  // Compute community stats per placeId
  const communityStatsByPlace = useMemo(() => {
    const acc: Record<string, { sum: number; count: number; avg: number }> = {};
    for (const r of reviews) {
      if (!acc[r.placeId]) {
        acc[r.placeId] = { sum: 0, count: 0, avg: 0 };
      }
      acc[r.placeId].sum += r.rating;
      acc[r.placeId].count += 1;
      acc[r.placeId].avg = acc[r.placeId].sum / acc[r.placeId].count;
    }
    return acc;
  }, [reviews]);

  const displayedPlaces = useMemo(() => {
    if (!onlyFavorites) return places;
    return places.filter((p) => favoriteIds.includes(p.id));
  }, [places, onlyFavorites, favoriteIds]);

  const handleOpenDetail = useCallback(
    (place: KoreanPlace) => {
      setSelectedPlace(place);
      setDetailPlace(place);
      void fetchRichPlaceDetails(place.id).then((rich) => {
        if (rich) {
          setDetailPlace((curr) =>
            curr && curr.id === place.id ? { ...curr, ...rich } : curr,
          );
        }
      });
    },
    [fetchRichPlaceDetails],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedSearch(searchInput.trim());
  };

  const handleOpenPhotoUpload = (place: KoreanPlace | null) => {
    if (!user) {
      onSignIn();
      return;
    }
    setUploadTargetPlace(place);
    setUploadModalOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-zinc-200 rounded-xl p-7 sm:p-9">
            <div className="space-y-5">
              <p className="text-xs font-medium text-[#C83228] tracking-wide">
                首爾 · 釜山美食地圖指南
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-zinc-900 leading-[1.15] text-balance">
                尋味韓國餐桌：真實評分與即時地圖指引
              </h1>
              <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed">
                整合 Google Maps 即時餐廳位置與大眾運輸路線規劃、旅人真實食評打分、道地韓文特色菜單解析，以及社群實拍美食攝影牆。
              </p>
            </div>

            <div className="pt-8 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#map-explore"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>探索地圖與路線</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
                <a
                  href="#featured-menus"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-zinc-300 bg-white text-zinc-800 rounded-lg hover:border-zinc-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>特色菜單百科</span>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-zinc-100 text-xs">
                <div>
                  <span className="text-zinc-500 block">探索街區</span>
                  <span className="text-base font-semibold text-zinc-900 tabular-nums mt-0.5 block">
                    5 大美食圈
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">社群食評</span>
                  <span className="text-base font-semibold text-zinc-900 tabular-nums mt-0.5 block">
                    {reviews.length} 則真實評分
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">美食攝影</span>
                  <span className="text-base font-semibold text-zinc-900 tabular-nums mt-0.5 block">
                    {sharedPhotos.length} 張實拍
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-zinc-200 min-h-[300px] lg:min-h-[420px]">
            <img
              src={HERO_IMAGE_URL}
              alt="首爾傳統韓式烤肉與小菜餐桌"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs text-zinc-200 mb-1">
                  韓式餐桌美學 · 한식 상차림
                </p>
                <p className="text-lg font-medium">
                  炭火炙烤、石鍋藥膳與十數道手作小菜的日常盛宴
                </p>
              </div>
              <span className="text-xs text-zinc-300 shrink-0">
                支援首爾與釜山即時路線規劃
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Map & Search Section */}
      <section id="map-explore" className="py-10 border-t border-zinc-200 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#C83228] mb-1.5">
              即時地圖探索與交通指引
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-zinc-900 text-balance">
              {activeDistrict.name}（{activeDistrict.koreanName}）
            </h2>
            <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl">
              {activeDistrict.summary}
            </p>
          </div>

          {/* Custom Search Input */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜尋韓國美食或餐廳（如：醬蟹、陳玉華）"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              搜尋
            </button>
            {submittedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSubmittedSearch('');
                }}
                className="px-3 py-2 text-xs text-zinc-600 hover:text-zinc-900 whitespace-nowrap shrink-0"
              >
                清除
              </button>
            )}
          </form>
        </div>

        {/* District Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {DISTRICT_PRESETS.map((dist) => {
            const active = dist.id === activeDistrict.id;
            return (
              <button
                key={dist.id}
                type="button"
                onClick={() => {
                  setSelectedDistrictId(dist.id);
                  setSelectedPlace(null);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                {dist.name}
              </button>
            );
          })}
        </div>

        {/* Cuisine Category Segmented Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {CUISINE_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.key);
                  setSubmittedSearch('');
                  setSearchInput('');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.key && !submittedSearch
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {user && (
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                onlyFavorites
                  ? 'bg-[#C83228] text-white border-[#C83228]'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span>我的收藏 ({favoriteIds.length})</span>
            </button>
          )}
        </div>

        {/* Google Map + Route Guidance Component */}
        <KoreaFoodMap
          center={activeDistrict.center}
          places={displayedPlaces}
          selectedPlace={selectedPlace}
          onSelectPlace={(p) => setSelectedPlace(p)}
          communityStatsByPlace={communityStatsByPlace}
        />
      </section>

      {/* Restaurant Directory Cards */}
      <section id="restaurants" className="py-10 space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-zinc-900">
              {submittedSearch
                ? `「${submittedSearch}」搜尋結果`
                : `${activeDistrict.name} · ${activeCategoryConfig.label}`}
            </h2>
            <p className="text-xs text-zinc-500 mt-1 tabular-nums">
              共找到 {displayedPlaces.length} 間在地餐廳（資料即時源自 Google 地圖）
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-zinc-200 rounded-xl overflow-hidden h-[380px] animate-pulse"
              >
                <div className="h-48 bg-zinc-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-zinc-200 rounded w-1/3" />
                  <div className="h-5 bg-zinc-200 rounded w-3/4" />
                  <div className="h-4 bg-zinc-200 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-zinc-700">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
            >
              重新載入餐廳資料
            </button>
          </div>
        ) : displayedPlaces.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-medium text-zinc-800">
              {onlyFavorites ? '目前尚未收藏此區域的餐廳' : '此條件下暫無符合餐廳'}
            </p>
            <p className="text-xs text-zinc-500">
              建議切換其他韓國美食街區或選擇「全部料理」。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedPlaces.map((place, index) => {
              const commStats = communityStatsByPlace[place.id];
              const isSelected = selectedPlace?.id === place.id;
              const isFav = favoriteIds.includes(place.id);
              const imgUrl =
                (place.photoUrls[0] && !brokenCardImgs[place.id]
                  ? place.photoUrls[0]
                  : null) || CATEGORY_IMAGES[place.matchedCategory];

              return (
                <article
                  key={place.id}
                  className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-[#C83228] ring-1 ring-[#C83228]'
                      : 'border-zinc-200'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden">
                      <img
                        src={imgUrl}
                        alt={place.displayName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenCardImgs((prev) => ({ ...prev, [place.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(place.id)}
                        aria-label={isFav ? '取消收藏' : '收藏餐廳'}
                        className={`absolute top-3 right-3 p-2 rounded-lg border transition-colors ${
                          isFav
                            ? 'bg-[#C83228] border-[#C83228] text-white'
                            : 'bg-black/45 border-white/25 text-white hover:bg-black/70'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/65 text-white text-xs font-mono tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span className="truncate">{place.primaryTypeDisplayName}</span>
                        {place.rating !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-zinc-800 font-medium tabular-nums shrink-0">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              {place.rating.toFixed(1)}
                              {place.userRatingCount
                                ? ` (${place.userRatingCount})`
                                : ''}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold text-zinc-900 leading-snug line-clamp-1">
                        {place.displayName}
                      </h3>

                      <p className="text-xs text-zinc-500 flex items-start gap-1.5 line-clamp-2 min-h-[2rem]">
                        <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                        <span>{place.formattedAddress}</span>
                      </p>

                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs tabular-nums">
                        <span className="text-zinc-500">食客真實評分</span>
                        {commStats ? (
                          <span className="font-semibold text-[#C83228]">
                            {commStats.avg.toFixed(1)} 星（{commStats.count} 則）
                          </span>
                        ) : (
                          <span className="text-zinc-400">尚無食評 · 搶先評價</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlace(place);
                        document
                          .getElementById('map-explore')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-white border border-zinc-300 text-zinc-800 rounded-lg hover:border-zinc-900 transition-colors whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>地圖指引</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(place)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap"
                    >
                      <Utensils className="w-3.5 h-3.5" />
                      <span>特色菜單與評分</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Menu Showcase */}
      <FeaturedMenuShowcase
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSubmittedSearch('');
          setSearchInput('');
        }}
      />

      {/* Photo Sharing Area */}
      <PhotoSharingGallery
        user={user}
        places={places}
        photos={sharedPhotos}
        preselectedPlace={uploadTargetPlace || selectedPlace}
        uploadModalOpen={uploadModalOpen}
        onOpenUploadModal={() => handleOpenPhotoUpload(selectedPlace)}
        onCloseUploadModal={() => setUploadModalOpen(false)}
        onSignIn={onSignIn}
      />

      {/* Slide-over Restaurant Detail Drawer (Featured Menu + Real User Reviews + Info) */}
      {detailPlace && (
        <RestaurantDetailPanel
          place={detailPlace}
          user={user}
          reviews={reviews.filter((r) => r.placeId === detailPlace.id)}
          menuHighlights={menuHighlights.filter((m) => m.placeId === detailPlace.id)}
          photos={sharedPhotos.filter((p) => p.placeId === detailPlace.id)}
          isFavorite={favoriteIds.includes(detailPlace.id)}
          onToggleFavorite={onToggleFavorite}
          onClose={() => setDetailPlace(null)}
          onSignIn={onSignIn}
          onOpenPhotoUpload={(p) => handleOpenPhotoUpload(p)}
        />
      )}
    </main>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [sharedPhotos, setSharedPhotos] = useState<SharedPhotoRecord[]>([]);
  const [menuHighlights, setMenuHighlights] = useState<MenuHighlightRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Listen to Google Maps Platform quota events
  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to public community collections once Firebase auth state is initialized
  useEffect(() => {
    if (!authReady) return;
    const unsubReviews = subscribePublicReviews(
      setReviews,
      (err) => console.error('Reviews sync error:', err),
    );
    const unsubPhotos = subscribeSharedPhotos(
      setSharedPhotos,
      (err) => console.error('Photos sync error:', err),
    );
    const unsubMenus = subscribeMenuHighlights(
      setMenuHighlights,
      (err) => console.error('Menu highlights sync error:', err),
    );
    return () => {
      unsubReviews();
      unsubPhotos();
      unsubMenus();
    };
  }, [authReady]);

  // Load private favorites for signed-in user
  useEffect(() => {
    if (!authReady || !user?.uid) {
      setFavoriteIds([]);
      return;
    }
    let cancelled = false;
    void loadUserFavoriteIds(user.uid)
      .then((ids) => {
        if (!cancelled) setFavoriteIds(ids);
      })
      .catch((err) => console.error('Favorites load error:', err));
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google sign-in error:', err);
      setAuthError('Google 登入視窗已關閉或暫時無法登入，請再試一次。');
    }
  };

  const handleToggleFavorite = async (placeId: string) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    const next = favoriteIds.includes(placeId)
      ? favoriteIds.filter((id) => id !== placeId)
      : [...favoriteIds, placeId];
    setFavoriteIds(next);
    try {
      await saveUserFavoriteIds(user, next);
    } catch (err) {
      console.error('Save favorite error:', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-zinc-900">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white/95 backdrop-blur border-b border-zinc-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#"
            className="font-editorial text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
          >
            韓國食味誌
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
            <a
              href="#map-explore"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              地圖探索
            </a>
            <a
              href="#restaurants"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              餐廳指南
            </a>
            <a
              href="#featured-menus"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              特色菜單
            </a>
            <a
              href="#photo-gallery"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              照片分享
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-zinc-100 text-zinc-900 rounded-lg hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[120px] truncate">
                  {user.displayName || '已登入'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-zinc-500" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                Google 登入
              </button>
            )}
          </div>
        </div>
      </header>

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-red-50 border border-red-200 text-[#C83228] px-4 py-2.5 rounded-lg text-xs flex items-center justify-between">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="underline font-medium"
            >
              關閉
            </button>
          </div>
        </div>
      )}

      {GOOGLE_MAPS_API_KEY ? (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="zh-TW" region="kr">
          <ExplorerContent
            user={user}
            reviews={reviews}
            sharedPhotos={sharedPhotos}
            menuHighlights={menuHighlights}
            favoriteIds={favoriteIds}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onSignIn={() => void handleSignIn()}
          />
        </APIProvider>
      ) : (
        <div className="max-w-3xl mx-auto my-16 bg-white border border-zinc-200 rounded-xl p-8 text-center space-y-3">
          <Camera className="w-8 h-8 text-zinc-400 mx-auto" />
          <h2 className="text-lg font-semibold text-zinc-900">
            尚未偵測到 Google Maps API 金鑰
          </h2>
          <p className="text-sm text-zinc-600">
            請確認環境變數 VITE_GOOGLE_MAPS_API_KEY 已設定後重新啟動服務。
          </p>
        </div>
      )}

      <footer className="mt-auto border-t border-zinc-200 bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div>
            <span className="font-semibold text-zinc-900">韓國食味誌 · Hansik Atlas</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>首爾與釜山在地餐廳地圖、真實評分與韓食攝影社群</span>
          </div>
          <div>
            <span>餐廳地點與路線由 Google Maps Platform 提供</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
