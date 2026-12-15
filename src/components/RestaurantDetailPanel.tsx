import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { CATEGORY_IMAGES, SIGNATURE_DISH_CATALOG } from '../data/koreanCuisineCatalog';
import {
  createMenuHighlight,
  createReview,
  deleteMenuHighlight,
  deleteReview,
  updateReview,
} from '../lib/firebase';
import type {
  KoreanPlace,
  MenuHighlightRecord,
  ReviewRecord,
  SharedPhotoRecord,
} from '../types/gastronomy';

interface RestaurantDetailPanelProps {
  place: KoreanPlace;
  user: User | null;
  reviews: ReviewRecord[];
  menuHighlights: MenuHighlightRecord[];
  photos: SharedPhotoRecord[];
  isFavorite: boolean;
  onToggleFavorite: (placeId: string) => void;
  onClose: () => void;
  onSignIn: () => void;
  onOpenPhotoUpload: (place: KoreanPlace) => void;
}

export const RestaurantDetailPanel: React.FC<RestaurantDetailPanelProps> = ({
  place,
  user,
  reviews,
  menuHighlights,
  photos,
  isFavorite,
  onToggleFavorite,
  onClose,
  onSignIn,
  onOpenPhotoUpload,
}) => {
  const [activeTab, setActiveTab] = useState<'menu' | 'reviews' | 'info'>('menu');

  // Review Form State
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [recommendedDish, setRecommendedDish] = useState('');
  const [visitPeriod, setVisitPeriod] = useState('晚餐');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  // Menu Highlight Form State
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [dishName, setDishName] = useState('');
  const [koreanName, setKoreanName] = useState('');
  const [priceKrw, setPriceKrw] = useState('');
  const [spiceLevel, setSpiceLevel] = useState<'不辣' | '微辣' | '中辣' | '大辣'>('不辣');
  const [dishDescription, setDishDescription] = useState('');
  const [submittingMenu, setSubmittingMenu] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const matchedCatalogDishes = SIGNATURE_DISH_CATALOG.filter(
    (d) => d.category === place.matchedCategory,
  );
  const communityAvg =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : null;

  const primaryImage =
    (place.photoUrls[0] && !imgFailed[place.photoUrls[0]] ? place.photoUrls[0] : null) ||
    CATEGORY_IMAGES[place.matchedCategory];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError('請輸入您的真實用餐心得。');
      return;
    }
    setSubmittingReview(true);
    setReviewError(null);
    try {
      if (editingReviewId) {
        await updateReview(editingReviewId, {
          rating,
          recommendedDish,
          visitPeriod,
          comment,
        });
        setEditingReviewId(null);
      } else {
        await createReview({
          placeId: place.id,
          restaurantName: place.displayName,
          rating,
          recommendedDish,
          visitPeriod,
          comment,
        });
      }
      setRating(5);
      setRecommendedDish('');
      setComment('');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : '評分送出失敗，請稍後再試。');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStartEdit = (rev: ReviewRecord) => {
    setEditingReviewId(rev.id);
    setRating(rev.rating);
    setRecommendedDish(rev.recommendedDish);
    setVisitPeriod(rev.visitPeriod || '晚餐');
    setComment(rev.comment);
    setActiveTab('reviews');
  };

  const handleMenuSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim() || !dishDescription.trim()) {
      setMenuError('請填寫菜色名稱與口味介紹。');
      return;
    }
    setSubmittingMenu(true);
    setMenuError(null);
    try {
      await createMenuHighlight({
        placeId: place.id,
        restaurantName: place.displayName,
        dishName,
        koreanName,
        priceKrw,
        description: dishDescription,
        spiceLevel,
      });
      setDishName('');
      setKoreanName('');
      setPriceKrw('');
      setDishDescription('');
      setShowMenuForm(false);
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : '新增菜色失敗，請稍後再試。');
    } finally {
      setSubmittingMenu(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={place.displayName}
    >
      <div className="w-full max-w-2xl bg-[#F9F8F6] h-full overflow-y-auto border-l border-zinc-200 flex flex-col">
        {/* Top Cover Image */}
        <div className="relative h-60 sm:h-72 bg-zinc-900 shrink-0">
          {!imgFailed[primaryImage] ? (
            <img
              src={primaryImage}
              alt={place.displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed((prev) => ({ ...prev, [primaryImage]: true }))}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-400">
              <Utensils className="w-8 h-8" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(place.id)}
              aria-label={isFavorite ? '取消收藏餐廳' : '收藏餐廳'}
              className={`p-2.5 rounded-lg border transition-colors ${
                isFavorite
                  ? 'bg-[#C83228] border-[#C83228] text-white'
                  : 'bg-black/50 border-white/20 text-white hover:bg-black/70'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉餐廳詳情"
              className="p-2.5 rounded-lg bg-black/50 border border-white/20 text-white hover:bg-black/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-5 left-6 right-6 text-white">
            <div className="flex items-center gap-2 text-xs text-zinc-200 mb-1.5">
              <span>{place.primaryTypeDisplayName}</span>
              {place.isOpenNow !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{place.isOpenNow ? '營業中' : '目前休息'}</span>
                </>
              )}
              {place.rating !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Google {place.rating.toFixed(1)} ({place.userRatingCount ?? 0} 則)
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-balance">
              {place.displayName}
            </h2>
          </div>
        </div>

        {/* Rating Summary Bar & Quick Actions */}
        <div className="bg-white border-b border-zinc-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-xs text-zinc-500 block">食客真實評分</span>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-xl font-semibold text-[#C83228]">
                  {communityAvg !== null ? communityAvg.toFixed(1) : '尚無'}
                </span>
                <span className="text-xs text-zinc-500">
                  / 5.0（{reviews.length} 則真實食評）
                </span>
              </div>
            </div>
            {place.rating !== null && (
              <div className="pl-6 border-l border-zinc-200">
                <span className="text-xs text-zinc-500 block">Google 地圖評分</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span className="text-base font-semibold text-zinc-900">
                    {place.rating.toFixed(1)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenPhotoUpload(place)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>分享此店美食照</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white border-b border-zinc-200 px-6 flex items-center gap-6">
          {(
            [
              { id: 'menu', label: `特色菜單 (${matchedCatalogDishes.length + menuHighlights.length})` },
              { id: 'reviews', label: `真實評分 (${reviews.length})` },
              { id: 'info', label: `營業資訊與照片 (${place.photoUrls.length + photos.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'border-[#C83228] text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-6 space-y-6 flex-1">
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900">
                    推薦必點與特色菜單
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    結合韓食料理指南與社群食客實地品嚐推薦的招牌菜色
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      onSignIn();
                      return;
                    }
                    setShowMenuForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-300 bg-white text-zinc-800 rounded-lg hover:border-zinc-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增必點菜色</span>
                </button>
              </div>

              {showMenuForm && user && (
                <form
                  onSubmit={(e) => void handleMenuSubmit(e)}
                  className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        菜色名稱 *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        placeholder="例：炭烤醬燒牛排骨"
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        韓文菜名（選填）
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={koreanName}
                        onChange={(e) => setKoreanName(e.target.value)}
                        placeholder="例：양념소갈비"
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        參考價格（韓元）
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={priceKrw}
                        onChange={(e) => setPriceKrw(e.target.value)}
                        placeholder="例：₩28,000"
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        辣度分級
                      </label>
                      <select
                        value={spiceLevel}
                        onChange={(e) =>
                          setSpiceLevel(e.target.value as '不辣' | '微辣' | '中辣' | '大辣')
                        }
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:border-zinc-900"
                      >
                        <option value="不辣">不辣</option>
                        <option value="微辣">微辣</option>
                        <option value="中辣">中辣</option>
                        <option value="大辣">大辣</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      菜色風味與點餐建議 *
                    </label>
                    <textarea
                      required
                      rows={3}
                      maxLength={400}
                      value={dishDescription}
                      onChange={(e) => setDishDescription(e.target.value)}
                      placeholder="描述肉質、湯頭、份量或建議吃法..."
                      className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  {menuError && <p className="text-xs text-[#C83228]">{menuError}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMenuForm(false)}
                      className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={submittingMenu}
                      className="px-4 py-2 text-xs font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] disabled:opacity-50"
                    >
                      {submittingMenu ? '發布中...' : '發布推薦菜色'}
                    </button>
                  </div>
                </form>
              )}

              {/* Community Menu Highlights */}
              {menuHighlights.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-zinc-500">食客實地登錄菜單</p>
                  <div className="divide-y divide-zinc-200 bg-white border border-zinc-200 rounded-xl">
                    {menuHighlights.map((item) => (
                      <div key={item.id} className="p-4 space-y-1.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-sm font-semibold text-zinc-900">
                              {item.dishName}
                              {item.koreanName && (
                                <span className="ml-2 text-xs font-normal text-zinc-500">
                                  {item.koreanName}
                                </span>
                              )}
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5 tabular-nums">
                              {item.priceKrw && <span>{item.priceKrw}</span>}
                              {item.priceKrw && <span aria-hidden="true">·</span>}
                              <span>{item.spiceLevel}</span>
                              <span aria-hidden="true">·</span>
                              <span>由 {item.authorName} 推薦</span>
                            </div>
                          </div>
                          {user?.uid === item.authorId && (
                            <button
                              type="button"
                              onClick={() => void deleteMenuHighlight(item.id)}
                              aria-label="刪除推薦菜色"
                              className="p-1.5 text-zinc-400 hover:text-[#C83228] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-zinc-700 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Curated Culinary Guide Dishes */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-zinc-500">同系韓式經典必點指南</p>
                <div className="space-y-3">
                  {matchedCatalogDishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-semibold text-zinc-900">
                          {dish.name}
                          <span className="ml-2 text-xs font-normal text-zinc-500">
                            {dish.koreanName}
                          </span>
                        </h4>
                        <span className="text-xs font-mono text-zinc-700 tabular-nums shrink-0">
                          {dish.priceRangeKrw}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-500">
                        辣度：{dish.spiceLevel}
                      </div>
                      <p className="text-sm text-zinc-700 leading-relaxed">
                        {dish.description}
                      </p>
                      <p className="text-xs text-zinc-500 leading-relaxed pt-1 border-t border-zinc-100">
                        道地吃法：{dish.pairingTip}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {/* Write or Edit Real User Rating Form */}
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                {!user ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-zinc-900">
                        留下您的真實用餐評分
                      </h4>
                      <p className="text-xs text-zinc-500 mt-1">
                        登入 Google 帳號即可為此餐廳評分、推薦必點菜單與分享心得。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-4 py-2 text-xs font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] transition-colors whitespace-nowrap shrink-0"
                    >
                      Google 登入評分
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleReviewSubmit(e)} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-zinc-900">
                        {editingReviewId ? '編輯您的食評' : '撰寫真實評分與心得'}
                      </h4>
                      {editingReviewId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(null);
                            setComment('');
                            setRecommendedDish('');
                            setRating(5);
                          }}
                          className="text-xs text-zinc-500 hover:text-zinc-900"
                        >
                          取消編輯
                        </button>
                      )}
                    </div>

                    {/* Interactive 5-Star Picker */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-zinc-700">整體評分</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => {
                          const active = (hoverRating ?? rating) >= starVal;
                          return (
                            <button
                              key={starVal}
                              type="button"
                              onMouseEnter={() => setHoverRating(starVal)}
                              onMouseLeave={() => setHoverRating(null)}
                              onClick={() => setRating(starVal)}
                              aria-label={`評為 ${starVal} 顆星`}
                              className="p-1 transition-transform hover:scale-110"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  active
                                    ? 'fill-[#C83228] text-[#C83228]'
                                    : 'text-zinc-300'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs font-medium text-zinc-700 tabular-nums">
                        {hoverRating ?? rating}.0 星
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          最推薦菜色
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={recommendedDish}
                          onChange={(e) => setRecommendedDish(e.target.value)}
                          placeholder="例：厚切五花肉、醬油螃蟹"
                          className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          用餐時段
                        </label>
                        <select
                          value={visitPeriod}
                          onChange={(e) => setVisitPeriod(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:border-zinc-900"
                        >
                          <option value="午餐">午餐</option>
                          <option value="晚餐">晚餐</option>
                          <option value="宵夜">宵夜</option>
                          <option value="早午餐">早午餐</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        真實用餐心得 *
                      </label>
                      <textarea
                        required
                        rows={3}
                        maxLength={1200}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="分享口味細節、排隊時間、服務或交通建議..."
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>

                    {reviewError && <p className="text-xs text-[#C83228]">{reviewError}</p>}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-4 py-2 text-xs font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] disabled:opacity-50 transition-colors"
                      >
                        {submittingReview
                          ? '儲存中...'
                          : editingReviewId
                            ? '更新評分與評論'
                            : '送出真實評分'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Community Reviews List */}
              <div className="space-y-3">
                <h4 className="text-xs font-medium text-zinc-500">
                  用戶真實食評 ({reviews.length})
                </h4>
                {reviews.length === 0 ? (
                  <div className="bg-white border border-zinc-200 rounded-xl p-6 text-center text-sm text-zinc-500">
                    目前還沒有社群食評，成為第一位為「{place.displayName}」評分的旅人！
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <article
                        key={rev.id}
                        className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                              <span>{rev.authorName}</span>
                              <span aria-hidden="true" className="text-zinc-300">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#C83228] tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                {rev.rating.toFixed(1)}
                              </span>
                            </div>
                            <div className="text-xs text-zinc-500 mt-0.5 flex flex-wrap items-center gap-2">
                              <span>{rev.visitPeriod || '近期造訪'}</span>
                              {rev.recommendedDish && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>推薦：{rev.recommendedDish}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>
                                {new Date(rev.createdAtMs).toLocaleDateString('zh-TW')}
                              </span>
                            </div>
                          </div>

                          {user?.uid === rev.authorId && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(rev)}
                                aria-label="編輯評論"
                                className="p-1.5 text-zinc-400 hover:text-zinc-900 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteReview(rev.id)}
                                aria-label="刪除評論"
                                className="p-1.5 text-zinc-400 hover:text-[#C83228] transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line">
                          {rev.comment}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Google Maps Official Reviews */}
              {place.googleReviews && place.googleReviews.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-medium text-zinc-500">
                    Google 地圖精選評論摘錄
                  </h4>
                  <div className="space-y-2.5">
                    {place.googleReviews.map((gr, idx) => (
                      <div
                        key={idx}
                        className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-800">{gr.authorName}</span>
                          <span className="text-zinc-500 tabular-nums">
                            {gr.rating}.0 星
                            {gr.relativePublishTimeDescription
                              ? ` · ${gr.relativePublishTimeDescription}`
                              : ''}
                          </span>
                        </div>
                        {gr.text && (
                          <p className="text-xs text-zinc-600 leading-relaxed">{gr.text}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5 text-sm">
                {place.editorialSummary && (
                  <p className="text-zinc-700 leading-relaxed pb-3 border-b border-zinc-100">
                    {place.editorialSummary}
                  </p>
                )}
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                  <span className="text-zinc-700">{place.formattedAddress}</span>
                </div>
                {place.nationalPhoneNumber && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span className="text-zinc-700 font-mono text-xs tabular-nums">
                      {place.nationalPhoneNumber}
                    </span>
                  </div>
                )}
                {place.weekdayDescriptions.length > 0 && (
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                    <ul className="space-y-1 text-xs text-zinc-600 tabular-nums">
                      {place.weekdayDescriptions.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="pt-2 flex flex-wrap gap-4 text-xs">
                  {place.googleMapsURI && (
                    <a
                      href={place.googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#C83228] font-medium hover:underline"
                    >
                      <span>在 Google 地圖查看</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {place.websiteURI && (
                    <a
                      href={place.websiteURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-700 font-medium hover:underline"
                    >
                      <span>官方網站</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Place + Community Photos */}
              <div className="space-y-3">
                <h4 className="text-xs font-medium text-zinc-500">餐廳實景與用戶分享照片</h4>
                <div className="grid grid-cols-2 gap-3">
                  {photos.map((sp) => (
                    <figure
                      key={sp.id}
                      className="bg-white border border-zinc-200 rounded-xl overflow-hidden"
                    >
                      <div className="aspect-[4/3] bg-zinc-100">
                        <img
                          src={sp.photoUrl}
                          alt={sp.dishName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <figcaption className="p-2.5 text-xs">
                        <p className="font-medium text-zinc-900 truncate">{sp.dishName}</p>
                        <p className="text-zinc-500 truncate">{sp.authorName}</p>
                      </figcaption>
                    </figure>
                  ))}
                  {place.photoUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="aspect-[4/3] bg-zinc-100 border border-zinc-200 rounded-xl overflow-hidden"
                    >
                      {!imgFailed[url] ? (
                        <img
                          src={url}
                          alt={`${place.displayName} 實景 ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed((prev) => ({ ...prev, [url]: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                          暫無預覽
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
