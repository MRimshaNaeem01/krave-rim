import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { slugify } from '../common/utils/slugify';
import { paginate } from '../common/dto/pagination.dto';
import { ApprovalStatus, Restaurant, RestaurantDocument } from './schemas/restaurant.schema';

@Injectable()
export class RestaurantsService {
  constructor(@InjectModel(Restaurant.name) private restaurantModel: Model<RestaurantDocument>) {}

  async createForOwner(ownerId: string, dto: any) {
    const existing = await this.restaurantModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (existing) throw new BadRequestException('Restaurant profile already exists for this account');
    const slug = await this.uniqueSlug(dto.name || 'restaurant');
    const doc = await this.restaurantModel.create({
      ...dto,
      ownerId: new Types.ObjectId(ownerId),
      slug,
      approvalStatus: ApprovalStatus.PENDING,
    });
    return doc;
  }

  async findPublic(query: any) {
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 12, 50);
    const filter: any = { approvalStatus: ApprovalStatus.APPROVED };
    if (query.search) filter.$text = { $search: query.search };
    if (query.cuisine) filter.cuisineTypes = { $in: [query.cuisine] };
    if (query.isOpen === 'true') filter.isOpen = true;
    const sort: any = query.sort === 'rating' ? { averageRating: -1 } : query.sort === 'prep' ? { estimatedPreparationTime: 1 } : { createdAt: -1 };
    const [items, total] = await Promise.all([
      this.restaurantModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      this.restaurantModel.countDocuments(filter),
    ]);
    return paginate(items, total, page, limit);
  }

  async findPublicBySlug(slug: string) {
    const doc = await this.restaurantModel.findOne({ slug, approvalStatus: ApprovalStatus.APPROVED });
    if (!doc) throw new NotFoundException('Restaurant not found');
    return doc;
  }

  async findByOwner(ownerId: string) {
    let doc = await this.restaurantModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!doc) {
      // Self-heal for accounts created before auto-provisioning existed.
      doc = await this.restaurantModel.create({
        ownerId: new Types.ObjectId(ownerId),
        name: 'My Restaurant',
        slug: await this.uniqueSlug('my-restaurant'),
        description: '',
        address: '',
        phone: '',
        cuisineTypes: [],
        openingHours: [],
        minimumOrderAmount: 0,
        estimatedPreparationTime: 30,
        deliveryAvailability: true,
        isOpen: false,
        isTemporarilyPaused: false,
        approvalStatus: ApprovalStatus.PENDING,
      });
    }
    return doc;
  }

  async updateByOwner(ownerId: string, dto: any) {
    const doc = await this.restaurantModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!doc) throw new NotFoundException('Restaurant profile not found');
    // owner cannot self-approve or change commission
    delete dto.approvalStatus;
    delete dto.commissionPercentage;
    delete dto.ownerId;
    if (dto.name && dto.name !== doc.name) dto.slug = await this.uniqueSlug(dto.name, doc.id);
    Object.assign(doc, dto);
    await doc.save();
    return doc;
  }

  async adminList(query: any) {
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const filter: any = {};
    if (query.approvalStatus) filter.approvalStatus = query.approvalStatus;
    if (query.search) filter.name = { $regex: query.search, $options: 'i' };
    const [items, total] = await Promise.all([
      this.restaurantModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('ownerId', 'fullName email phone'),
      this.restaurantModel.countDocuments(filter),
    ]);
    return paginate(items, total, page, limit);
  }

  async adminUpdate(id: string, dto: any) {
    const doc = await this.restaurantModel.findById(id);
    if (!doc) throw new NotFoundException('Restaurant not found');
    if (dto.name && dto.name !== doc.name) dto.slug = await this.uniqueSlug(dto.name, doc.id);
    Object.assign(doc, dto);
    await doc.save();
    return doc;
  }

  async findById(id: string) {
    const doc = await this.restaurantModel.findById(id);
    if (!doc) throw new NotFoundException('Restaurant not found');
    return doc;
  }

  async assertOwnerRestaurant(ownerId: string) {
    const doc = await this.findByOwner(ownerId);
    return doc;
  }

  private async uniqueSlug(name: string, excludeId?: string) {
    const base = slugify(name) || 'restaurant';
    let slug = base;
    let i = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const found = await this.restaurantModel.findOne({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }).select('_id');
      if (!found) return slug;
      slug = `${base}-${i++}`;
    }
  }
}
