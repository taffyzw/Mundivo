import { Product } from '../types';

/**
 * Maps a Supabase `products` row into the client-side Product model.
 *
 * Returns null when the row is missing the fields required to render a listing.
 * Keeping this mapping in a pure module makes it testable without React or a
 * live Supabase client.
 */
export function mapProductRow(row: Record<string, unknown> | null | undefined): Product | null {
  if (!row || !row.id || !row.name) return null;

  const images = Array.isArray(row.images)
    ? row.images.map((image) => String(image)).filter(Boolean)
    : [];

  const deliveryOptions = Array.isArray(row.delivery_options)
    ? row.delivery_options.map((option) => String(option)).filter(Boolean)
    : undefined;

  return {
    id: String(row.id),
    farmerId: String(row.farmer_id || ''),
    farmerName: String(row.farmer_name || ''),
    farmerAvatar: String(row.farmer_avatar || ''),
    farmerVerified: Boolean(row.farmer_verified),
    farmName: row.farm_name ? String(row.farm_name) : undefined,
    name: String(row.name),
    category: String(row.category || 'Grains & Cereals') as Product['category'],
    description: String(row.description || ''),
    price: row.price != null ? Number(row.price) : undefined,
    pricePerUnit: row.price_per_unit != null ? Number(row.price_per_unit) : undefined,
    currency: String(row.currency || 'USD'),
    unit: String(row.unit || ''),
    quantityAvailable: Number(row.quantity_available || 0),
    minimumOrderQuantity: row.minimum_order_quantity != null ? Number(row.minimum_order_quantity) : undefined,
    minimumOrder: row.minimum_order != null ? Number(row.minimum_order) : undefined,
    location: String(row.location || ''),
    province: row.province ? String(row.province) : undefined,
    images,
    harvestDate: row.harvest_date ? String(row.harvest_date) : undefined,
    organic: Boolean(row.organic),
    deliveryOptions,
    status: row.status ? String(row.status) : undefined,
    availabilityStatus: row.availability_status ? String(row.availability_status) : undefined,
    moderationStatus: row.moderation_status
      ? (String(row.moderation_status) as Product['moderationStatus'])
      : undefined,
    moderationNotes: row.moderation_notes ? String(row.moderation_notes) : undefined,
    contactPreference: row.contact_preference ? String(row.contact_preference) : undefined,
    deliveryAvailable: Boolean(row.delivery_available),
    isVerified: Boolean(row.is_verified),
    reportCount: row.report_count != null ? Number(row.report_count) : undefined,
    createdAt: row.created_at ? String(row.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

export function canManageProduct(ownerId: string, currentUserId: string, isAdmin: boolean): boolean {
  return isAdmin || (Boolean(ownerId) && ownerId === currentUserId);
}