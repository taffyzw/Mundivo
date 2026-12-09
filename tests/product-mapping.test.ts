import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canManageProduct, mapProductRow } from '../src/lib/productMapping';

describe('mapProductRow', () => {
  it('maps a complete Supabase row into the Product model', () => {
    const product = mapProductRow({
      id: '11111111-1111-1111-1111-111111111111',
      farmer_id: 'farmer-1',
      farmer_name: 'Tendai Moyo',
      farmer_avatar: 'https://example.com/avatar.jpg',
      farmer_verified: true,
      farm_name: 'Green Valley Farm',
      name: 'White Maize',
      category: 'Grains & Cereals',
      description: 'Grade A maize',
      price: 320,
      price_per_unit: 320,
      currency: 'USD',
      unit: 'tonne',
      quantity_available: 350,
      minimum_order_quantity: 5,
      minimum_order: 5,
      location: 'Bindura',
      province: 'Mashonaland Central',
      images: ['https://example.com/maize.jpg'],
      harvest_date: '2026-11-25',
      organic: true,
      delivery_options: ['Farm Pickup'],
      status: 'available',
      availability_status: 'in_stock',
      moderation_status: 'active',
      moderation_notes: null,
      contact_preference: 'Chat',
      delivery_available: true,
      is_verified: true,
      report_count: 0,
      created_at: '2026-11-25T10:00:00.000Z',
    });

    assert.ok(product);
    assert.equal(product?.id, '11111111-1111-1111-1111-111111111111');
    assert.equal(product?.farmerId, 'farmer-1');
    assert.equal(product?.name, 'White Maize');
    assert.equal(product?.pricePerUnit, 320);
    assert.deepEqual(product?.images, ['https://example.com/maize.jpg']);
    assert.equal(product?.createdAt, '2026-11-25');
  });

  it('returns null for rows missing id or name', () => {
    assert.equal(mapProductRow({ id: '123' }), null);
    assert.equal(mapProductRow({ name: 'Maize' }), null);
    assert.equal(mapProductRow(null), null);
  });

  it('defaults missing arrays and numeric values safely', () => {
    const product = mapProductRow({
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Tomatoes',
    });

    assert.ok(product);
    assert.deepEqual(product?.images, []);
    assert.equal(product?.quantityAvailable, 0);
    assert.equal(product?.currency, 'USD');
  });
});

describe('canManageProduct', () => {
  it('allows the owner', () => {
    assert.equal(canManageProduct('farmer-1', 'farmer-1', false), true);
  });

  it('allows an administrator', () => {
    assert.equal(canManageProduct('farmer-1', 'farmer-2', true), true);
  });

  it('rejects a different non-admin user', () => {
    assert.equal(canManageProduct('farmer-1', 'farmer-2', false), false);
  });
});