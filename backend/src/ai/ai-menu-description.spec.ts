import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AiMenuDescriptionService } from './ai-menu-description.service';

const ownerId = new Types.ObjectId().toString();
const menuItemId = new Types.ObjectId().toString();

function setup(options: { restaurant?: any; item?: any; enabled?: boolean; providerJson?: any } = {}) {
  const restaurantModel = {
    findOne: jest.fn().mockResolvedValue(
      options.restaurant === undefined
        ? { _id: new Types.ObjectId(), name: 'Spice Garden (Demo)', ownerId: new Types.ObjectId(ownerId) }
        : options.restaurant,
    ),
  };
  const item =
    options.item === undefined
      ? {
          id: menuItemId,
          _id: new Types.ObjectId(menuItemId),
          name: 'Chicken Burger',
          description: 'Grilled chicken burger',
          categoryId: { name: 'Burgers' },
        }
      : options.item;
  const menuModel = {
    findOne: jest.fn().mockReturnValue({ populate: jest.fn().mockResolvedValue(item) }),
  };
  const menuService = { update: jest.fn().mockResolvedValue({ _id: menuItemId, description: 'saved' }) };
  const provider = {
    enabled: options.enabled ?? false,
    completeJson: jest.fn().mockResolvedValue(options.providerJson ?? null),
  };

  const service = new AiMenuDescriptionService(
    menuModel as any,
    restaurantModel as any,
    menuService as any,
    provider as any,
  );
  return { service, restaurantModel, menuModel, menuService, provider };
}

describe('AiMenuDescriptionService', () => {
  it('generates descriptions from item facts and owner notes without a provider', async () => {
    const { service } = setup();
    const result = await service.generate(ownerId, {
      menuItemId,
      language: 'en',
      details: 'Cooked in our signature tomato masala.',
    });
    expect(result.usedProvider).toBe(false);
    expect(result.variants).toHaveLength(2);
    const text = result.variants.map((variant) => variant.text).join(' ');
    expect(text).toContain('Cooked in our signature tomato masala.');
    expect(text).toContain('Chicken Burger');
    expect(text).not.toMatch(/gluten|calorie|best-selling/i);
  });

  it('supports Urdu and Roman Urdu output', async () => {
    const { service } = setup();
    const urdu = await service.generate(ownerId, { menuItemId, language: 'ur' });
    const roman = await service.generate(ownerId, { menuItemId, language: 'roman-ur' });
    expect(urdu.variants[0].text).toMatch(/[\u0600-\u06FF]/);
    expect(roman.variants[0].text).toMatch(/ki|menu|offering/i);
  });

  it('requires an owner restaurant profile', async () => {
    const { service } = setup({ restaurant: null });
    await expect(service.generate(ownerId, { menuItemId, language: 'en' })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('will not generate for another restaurant menu item', async () => {
    const { service, menuModel } = setup({ item: null });
    await expect(service.generate(ownerId, { menuItemId, language: 'en' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(menuModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: new Types.ObjectId(menuItemId) }),
    );
  });

  it('drops provider output that invents allergens or health claims', async () => {
    const { service } = setup({
      enabled: true,
      providerJson: {
        variants: [
          { style: 'short', text: 'A grilled chicken burger with house sauce.' },
          { style: 'detailed', text: 'Gluten free and only 300 calories, our best-selling healthy burger.' },
        ],
      },
    });
    const result = await service.generate(ownerId, { menuItemId, language: 'en' });
    expect(result.usedProvider).toBe(true);
    const detailed = result.variants.find((variant) => variant.style === 'detailed')!;
    expect(detailed.text).not.toMatch(/gluten|calorie|best-selling/i);
  });

  it('rejects a too-short description before saving', async () => {
    const { service, menuService } = setup();
    await expect(service.applyDescription(ownerId, menuItemId, '  yum  ')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(menuService.update).not.toHaveBeenCalled();
  });

  it('saves through the existing menu service after an ownership check', async () => {
    const { service, menuService } = setup();
    await service.applyDescription(
      ownerId,
      menuItemId,
      'A grilled chicken burger finished with our signature tomato masala.',
    );
    expect(menuService.update).toHaveBeenCalledWith(ownerId, menuItemId, {
      description: 'A grilled chicken burger finished with our signature tomato masala.',
    });
  });
});
