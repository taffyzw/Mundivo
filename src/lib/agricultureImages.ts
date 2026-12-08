/**
 * Curated real agricultural photography used by dashboard surfaces.
 * Local images are bundled with the app; remote images use Unsplash's stable
 * image CDN with explicit crop parameters.
 */
export const AGRICULTURE_IMAGES = {
  maizeHero: '/images/demo/farms/zimbabwe-maize-irrigation-hero.webp',
  maizeField: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1400&auto=format&fit=crop&q=82',
  farmland: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=1400&auto=format&fit=crop&q=82',
  irrigation: 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=1400&auto=format&fit=crop&q=82',
  farmer: '/images/demo/people/zimbabwean-horticulture-farmer.webp',
  grainFarmer: '/images/demo/people/zimbabwean-grain-farmer.webp',
  produce: '/images/demo/market/fresh-produce.webp',
  maizeAndWheat: '/images/demo/market/maize-and-wheat.webp',
  cattle: '/images/demo/market/boran-cattle.webp',
  poultry: '/images/demo/market/poultry-house.webp',
  tobacco: '/images/demo/market/tobacco-barn.webp',
  landscape: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&auto=format&fit=crop&q=82',
  sunflower: 'https://images.unsplash.com/photo-1597848212624-e6f0b27b6de0?w=900&auto=format&fit=crop&q=82',
  equipment: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=900&auto=format&fit=crop&q=82',
} as const;

const CROP_IMAGE_MAP: Array<[RegExp, string]> = [
  [/maize|mealies|corn/i, AGRICULTURE_IMAGES.maizeAndWheat],
  [/wheat|grain|barley|soy|soybean/i, AGRICULTURE_IMAGES.maizeField],
  [/sunflower/i, AGRICULTURE_IMAGES.sunflower],
  [/cattle|livestock|boran|beef/i, AGRICULTURE_IMAGES.cattle],
  [/poultry|chicken|broiler|layer/i, AGRICULTURE_IMAGES.poultry],
  [/tobacco/i, AGRICULTURE_IMAGES.tobacco],
  [/vegetable|horticulture|tomato|pepper/i, AGRICULTURE_IMAGES.produce],
  [/irrigat|borehole/i, AGRICULTURE_IMAGES.irrigation],
];

export function imageForCrop(crop: string): string {
  return CROP_IMAGE_MAP.find(([pattern]) => pattern.test(crop))?.[1] ?? AGRICULTURE_IMAGES.farmland;
}
