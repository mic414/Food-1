import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SIGNATURE_DISH_CATALOG } from '../data/koreanCuisineCatalog';
import type { KoreanCategoryKey } from '../types/gastronomy';

interface FeaturedMenuShowcaseProps {
  onSelectCategory: (category: KoreanCategoryKey) => void;
}

export const FeaturedMenuShowcase: React.FC<FeaturedMenuShowcaseProps> = ({
  onSelectCategory,
}) => {
  const [selectedSpice, setSelectedSpice] = useState<string>('全部');

  const featuredItems = SIGNATURE_DISH_CATALOG.filter((item) =>
    selectedSpice === '全部' ? true : item.spiceLevel === selectedSpice,
  );

  return (
    <section id="featured-menus" className="py-16 border-t border-zinc-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#C83228] mb-2">
            韓食風味百科
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-900 text-balance">
            各類名店特色菜單與道地吃法
          </h2>
          <p className="text-sm text-zinc-600 mt-2 max-w-2xl leading-relaxed">
            赴韓點餐不再只看圖片猜測——精選炭火燒肉、傳統藥膳湯品、醬油生蟹與百年市場小吃的標準韓文菜名、參考價格與行家搭配秘訣。
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-200/70 rounded-lg shrink-0 self-start md:self-auto">
          {['全部', '不辣', '微辣', '中辣'].map((spice) => (
            <button
              key={spice}
              type="button"
              onClick={() => setSelectedSpice(spice)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedSpice === spice
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {spice}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {featuredItems.map((dish) => (
          <article
            key={dish.id}
            className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div>
              {dish.image && (
                <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                  <img
                    src={dish.image}
                    alt={dish.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                  <span>{dish.koreanName}</span>
                  <span className="font-mono tabular-nums text-zinc-700">
                    {dish.priceRangeKrw}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-zinc-900">{dish.name}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {dish.description}
                </p>
                <p className="text-xs text-zinc-500 leading-relaxed pt-2 border-t border-zinc-100">
                  品嚐建議：{dish.pairingTip}
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between text-xs">
              <span className="text-zinc-500">辣度：{dish.spiceLevel}</span>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory(dish.category);
                  document
                    .getElementById('map-explore')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 font-medium text-[#C83228] hover:underline whitespace-nowrap shrink-0"
              >
                <span>在地圖尋找此類餐廳</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
