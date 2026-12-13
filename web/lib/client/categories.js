import { Apple, Carrot, Coffee, FlaskConical, Flame, Leaf, Sparkles, Wheat } from 'lucide-react';
// Shared, dependency-free data module (single source of truth with the API/SSR/sitemap)
import { CATEGORIES, CATEGORY_BY_SLUG } from '../../../backend/src/data/categories.js';

export { CATEGORIES, CATEGORY_BY_SLUG };

export const CATEGORY_ICONS = { Leaf, Sparkles, Carrot, Apple, FlaskConical, Flame, Coffee, Wheat };

export function categoryIcon(cat) {
  return CATEGORY_ICONS[cat?.icon] || Leaf;
}

export function categoryForProduct(product) {
  return CATEGORIES.find((c) => c.name === product?.category);
}

export function productsInCategory(products, cat) {
  return (products || []).filter((p) => p.category === cat.name);
}
