import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Camera, Heart, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import {
  checkUserLikedPhoto,
  compressImageToDataUrl,
  createSharedPhoto,
  deleteSharedPhoto,
  togglePhotoLike,
} from '../lib/firebase';
import type { KoreanPlace, SharedPhotoRecord } from '../types/gastronomy';

interface PhotoSharingGalleryProps {
  user: User | null;
  places: KoreanPlace[];
  photos: SharedPhotoRecord[];
  preselectedPlace: KoreanPlace | null;
  uploadModalOpen: boolean;
  onOpenUploadModal: () => void;
  onCloseUploadModal: () => void;
  onSignIn: () => void;
}

export const PhotoSharingGallery: React.FC<PhotoSharingGalleryProps> = ({
  user,
  places,
  photos,
  preselectedPlace,
  uploadModalOpen,
  onOpenUploadModal,
  onCloseUploadModal,
  onSignIn,
}) => {
  const [filterPlaceId, setFilterPlaceId] = useState<string>('all');
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [lightboxPhoto, setLightboxPhoto] = useState<SharedPhotoRecord | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Upload Form State
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('');
  const [customRestaurantName, setCustomRestaurantName] = useState<string>('');
  const [dishName, setDishName] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [photoSourceMode, setPhotoSourceMode] = useState<'file' | 'url'>('file');
  const [photoUrlInput, setPhotoUrlInput] = useState<string>('');
  const [compressedPreview, setCompressedPreview] = useState<string>('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedPlace) {
      setSelectedPlaceId(preselectedPlace.id);
      setCustomRestaurantName(preselectedPlace.displayName);
    } else if (places.length > 0 && !selectedPlaceId) {
      setSelectedPlaceId(places[0].id);
      setCustomRestaurantName(places[0].displayName);
    }
  }, [preselectedPlace, places, selectedPlaceId]);

  // Check liked status for visible photos when signed in
  useEffect(() => {
    if (!user || photos.length === 0) {
      setLikedMap({});
      return;
    }
    let cancelled = false;
    const checkLikes = async () => {
      const entries = await Promise.all(
        photos.slice(0, 24).map(async (p) => {
          try {
            const liked = await checkUserLikedPhoto(p.id);
            return [p.id, liked] as const;
          } catch {
            return [p.id, false] as const;
          }
        }),
      );
      if (cancelled) return;
      const next: Record<string, boolean> = {};
      for (const [id, liked] of entries) {
        next[id] = liked;
      }
      setLikedMap(next);
    };
    void checkLikes();
    return () => {
      cancelled = true;
    };
  }, [user, photos]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setUploadError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCompressedPreview(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '圖片處理失敗');
    } finally {
      setCompressing(false);
    }
  };

  const handlePublishPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalUrl =
      photoSourceMode === 'file' ? compressedPreview : photoUrlInput.trim();
    if (!finalUrl) {
      setUploadError('請先上傳一張美食照片或輸入圖片網址。');
      return;
    }
    if (!dishName.trim()) {
      setUploadError('請輸入這道美食的菜色名稱。');
      return;
    }
    const targetPlace = places.find((p) => p.id === selectedPlaceId);
    const placeId = targetPlace?.id || preselectedPlace?.id || 'seoul_korean_table';
    const restaurantName =
      targetPlace?.displayName ||
      customRestaurantName.trim() ||
      preselectedPlace?.displayName ||
      '韓國精選餐廳';

    setSubmitting(true);
    setUploadError(null);
    try {
      await createSharedPhoto({
        placeId,
        restaurantName,
        dishName,
        caption,
        photoUrl: finalUrl,
      });
      setDishName('');
      setCaption('');
      setPhotoUrlInput('');
      setCompressedPreview('');
      onCloseUploadModal();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '發布照片失敗，請稍後再試。');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (photoId: string) => {
    if (!user) {
      onSignIn();
      return;
    }
    try {
      const nextLiked = await togglePhotoLike(photoId);
      setLikedMap((prev) => ({ ...prev, [photoId]: nextLiked }));
    } catch (err) {
      console.error('Like toggle error:', err);
    }
  };

  const filteredPhotos =
    filterPlaceId === 'all'
      ? photos
      : photos.filter((p) => p.placeId === filterPlaceId);

  const uniqueRestaurantsInPhotos = Array.from(
    new Map(photos.map((p) => [p.placeId, p.restaurantName])).entries(),
  );

  return (
    <section id="photo-gallery" className="py-16 border-t border-zinc-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#C83228] mb-2">
            社群美食攝影牆
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-900 text-balance">
            食客實拍照片分享區域
          </h2>
          <p className="text-sm text-zinc-600 mt-2 max-w-2xl leading-relaxed">
            由各地旅人真實上傳的餐桌瞬間——從炭火烤肉油光到市場熱騰騰的綠豆煎餅，用鏡頭記錄韓國每一餐的溫度。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              onSignIn();
              return;
            }
            onOpenUploadModal();
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] transition-colors whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4" />
          <span>分享美食照片</span>
        </button>
      </div>

      {/* Restaurant Filter Bar */}
      {uniqueRestaurantsInPhotos.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
          <button
            type="button"
            onClick={() => setFilterPlaceId('all')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              filterPlaceId === 'all'
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
            }`}
          >
            全部攝影作品 ({photos.length})
          </button>
          {uniqueRestaurantsInPhotos.map(([pid, rname]) => (
            <button
              key={pid}
              type="button"
              onClick={() => setFilterPlaceId(pid)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                filterPlaceId === pid
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {rname}
            </button>
          ))}
        </div>
      )}

      {/* Gallery Grid */}
      {filteredPhotos.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center space-y-3">
          <ImagePlus className="w-8 h-8 text-zinc-300 mx-auto" />
          <h3 className="text-base font-semibold text-zinc-900">
            邀請您分享第一張韓國美食攝影
          </h3>
          <p className="text-sm text-zinc-500 max-w-md mx-auto leading-relaxed">
            登入後即可上傳您拍攝的烤肉、湯飯、咖啡廳甜點或市場小吃，所有照片將即時同步至社群相簿。
          </p>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                onSignIn();
                return;
              }
              onOpenUploadModal();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>立即上傳第一張照片</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPhotos.map((photo) => {
            const isLiked = Boolean(likedMap[photo.id]);
            const broken = Boolean(failedImages[photo.id]);
            return (
              <article
                key={photo.id}
                className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="aspect-[4/3] w-full bg-zinc-100 overflow-hidden text-left block"
                >
                  {!broken ? (
                    <img
                      src={photo.photoUrl}
                      alt={`${photo.restaurantName} - ${photo.dishName}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 text-xs gap-2 p-4">
                      <Camera className="w-6 h-6" />
                      <span>{photo.dishName}</span>
                    </div>
                  )}
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900 leading-snug">
                        {photo.dishName}
                      </h3>
                      {user?.uid === photo.authorId && (
                        <button
                          type="button"
                          onClick={() => void deleteSharedPhoto(photo.id)}
                          aria-label="刪除分享照片"
                          className="p-1 text-zinc-400 hover:text-[#C83228] transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#C83228] font-medium mt-0.5 truncate">
                      {photo.restaurantName}
                    </p>
                    {photo.caption && (
                      <p className="text-xs text-zinc-600 mt-2 line-clamp-2 leading-relaxed">
                        {photo.caption}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-zinc-100 text-xs text-zinc-500">
                    <span className="truncate">
                      {photo.authorName} · {new Date(photo.createdAtMs).toLocaleDateString('zh-TW')}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleLike(photo.id)}
                      className={`inline-flex items-center gap-1 font-medium tabular-nums transition-colors shrink-0 ${
                        isLiked ? 'text-[#C83228]' : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span>{photo.likesCount}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload Photo Modal */}
      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="分享韓國美食照片"
        >
          <div className="bg-white border border-zinc-200 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900">分享韓國美食照片</h3>
              <button
                type="button"
                onClick={onCloseUploadModal}
                aria-label="關閉上傳視窗"
                className="p-1.5 text-zinc-400 hover:text-zinc-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handlePublishPhoto(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  選擇餐廳
                </label>
                {places.length > 0 ? (
                  <select
                    value={selectedPlaceId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedPlaceId(val);
                      const found = places.find((p) => p.id === val);
                      if (found) setCustomRestaurantName(found.displayName);
                    }}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:border-zinc-900"
                  >
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={customRestaurantName}
                    onChange={(e) => setCustomRestaurantName(e.target.value)}
                    placeholder="輸入餐廳名稱"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                  />
                )}
              </div>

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
                  placeholder="例：炭烤厚切豬五花"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                />
              </div>

              {/* Photo Source Mode Switch */}
              <div>
                <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg mb-3">
                  <button
                    type="button"
                    onClick={() => setPhotoSourceMode('file')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      photoSourceMode === 'file'
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600'
                    }`}
                  >
                    從裝置上傳圖片
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoSourceMode('url')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      photoSourceMode === 'url'
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600'
                    }`}
                  >
                    貼上圖片網址
                  </button>
                </div>

                {photoSourceMode === 'file' ? (
                  <div className="space-y-3">
                    <label className="flex flex-col items-center justify-center border border-dashed border-zinc-300 rounded-xl p-5 cursor-pointer hover:border-zinc-900 transition-colors bg-zinc-50">
                      <Upload className="w-5 h-5 text-zinc-500 mb-1.5" />
                      <span className="text-xs font-medium text-zinc-700">
                        {compressing ? '正在最佳化圖片大小...' : '點擊選擇美食照片 (JPG / PNG)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleFileChange(e)}
                        className="hidden"
                      />
                    </label>
                    {compressedPreview && (
                      <div className="aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
                        <img
                          src={compressedPreview}
                          alt="預覽圖片"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  照片心得短評
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="寫下這道菜的驚豔之處或拍照時刻..."
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                />
              </div>

              {uploadError && <p className="text-xs text-[#C83228]">{uploadError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCloseUploadModal}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={submitting || compressing}
                  className="px-5 py-2 text-xs font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] disabled:opacity-50"
                >
                  {submitting ? '上傳發布中...' : '發布照片'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-w-3xl w-full bg-white rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black max-h-[65vh] flex items-center justify-center">
              <img
                src={lightboxPhoto.photoUrl}
                alt={lightboxPhoto.dishName}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="關閉大圖"
                className="absolute top-3 right-3 p-2 rounded-lg bg-black/60 text-white hover:bg-black/80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex items-start justify-between gap-4">
              <div>
                <h4 className="text-base font-semibold text-zinc-900">
                  {lightboxPhoto.dishName}
                </h4>
                <p className="text-xs text-[#C83228] font-medium mt-0.5">
                  {lightboxPhoto.restaurantName}
                </p>
                {lightboxPhoto.caption && (
                  <p className="text-sm text-zinc-600 mt-2 leading-relaxed">
                    {lightboxPhoto.caption}
                  </p>
                )}
              </div>
              <span className="text-xs text-zinc-500 shrink-0">
                攝影：{lightboxPhoto.authorName}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
