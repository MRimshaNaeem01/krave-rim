import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AiReorderService } from './ai-reorder.service';

const customerId = new Types.ObjectId().toString();
const orderId = new Types.ObjectId().toString();
const restaurantId = new Types.ObjectId();
const menuItemId = new Types.ObjectId();

function orderDoc(overrides: Record<string, any> = {}) {
  return {
    id: orderId,
    _id: new Types.ObjectId(orderId),
    orderNumber: 'KR-2026-0100',
    orderStatus: 'DELIVERED',
    customerId: new Types.ObjectId(customerId),
    restaurantId,
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    restaurantSnapshot: { name: 'Spice Garden (Demo)', slug: 'spice-garden-demo' },
    deliveryAddressSnapshot: { city: 'Bahawalnagar', area: 'Model Town' },
    items: [
      {
        menuItemId,
        name: 'Chicken Burger',
        price: 450,
        quantity: 2,
        image: null,
      },
    ],
    ...overrides,
  };
}

function build(overrides: {
  order?: any;
  menu?: any[];
  restaurant?: any;
  settings?: any;
  zone?: any;
} = {}) {
  const orderModel = {
    findOne: jest.fn().mockResolvedValue(overrides.order === undefined ? orderDoc() : overrides.order),
    find: jest.fn(),
  };
  const menuModel = {
    find: jest.fn().mockResolvedValue(
      overrides.menu ?? [{ id: menuItemId.toString(), name: 'Chicken Burger', price: 450, image: null, isAvailable: true }],
    ),
  };
  const restaurantModel = {
    findById: jest.fn().mockResolvedValue(
      overrides.restaurant ?? {
        id: restaurantId.toString(),
        name: 'Spice Garden (Demo)',
        slug: 'spice-garden-demo',
        isOpen: true,
        isTemporarilyPaused: false,
        approvalStatus: 'APPROVED',
        minimumOrderAmount: 300,
      },
    ),
  };
  const settingModel = {
    findOne: jest.fn().mockResolvedValue(overrides.settings ?? { deliveryFee: 80, freeDeliveryThreshold: null }),
    create: jest.fn(),
  };
  const zoneModel = { findOne: jest.fn().mockResolvedValue(overrides.zone ?? null) };

  const service = new AiReorderService(
    orderModel as any,
    menuModel as any,
    restaurantModel as any,
    settingModel as any,
    zoneModel as any,
  );
  return { service, orderModel, menuModel, restaurantModel };
}

describe('AiReorderService', () => {
  it('rejects an invalid order id', async () => {
    const { service } = build();
    await expect(service.preview(customerId, 'not-an-id')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not expose another customer order', async () => {
    const { service, orderModel } = build({ order: null });
    await expect(service.preview(customerId, orderId)).rejects.toBeInstanceOf(NotFoundException);
    expect(orderModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: new Types.ObjectId(customerId) }),
    );
  });

  it('refuses to reorder from a closed restaurant', async () => {
    const { service } = build({
      restaurant: {
        id: restaurantId.toString(),
        name: 'Spice Garden (Demo)',
        slug: 'spice-garden-demo',
        isOpen: false,
        isTemporarilyPaused: false,
        approvalStatus: 'APPROVED',
        minimumOrderAmount: 300,
      },
    });
    const preview = await service.preview(customerId, orderId);
    expect(preview.canReorder).toBe(false);
    expect(preview.message).toContain('currently closed');
    expect(preview.items.every((item) => !item.isAvailable)).toBe(true);
    expect(preview.availableSubtotal).toBe(0);
  });

  it('checks live menu availability and price changes', async () => {
    const { service } = build({
      menu: [{ id: menuItemId.toString(), name: 'Chicken Burger', price: 500, image: null, isAvailable: true }],
    });
    const preview = await service.preview(customerId, orderId);
    expect(preview.canReorder).toBe(true);
    expect(preview.items[0].priceChanged).toBe(true);
    expect(preview.items[0].previousPrice).toBe(450);
    expect(preview.items[0].currentPrice).toBe(500);
    // 2 x live price 500 + delivery 80, never the stale order total.
    expect(preview.availableSubtotal).toBe(1000);
    expect(preview.estimatedTotal).toBe(1080);
    expect(preview.message).toContain('prices have changed');
  });

  it('reports items that were removed from the menu', async () => {
    const { service } = build({ menu: [] });
    const preview = await service.preview(customerId, orderId);
    expect(preview.canReorder).toBe(false);
    expect(preview.items[0].isOnMenu).toBe(false);
    expect(preview.items[0].currentPrice).toBeNull();
    expect(preview.message).toContain('no longer available');
  });
});
