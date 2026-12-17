import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as argon2 from 'argon2';
import { Model } from 'mongoose';
import { Role } from '../common/utils/roles.enum';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RiderProfile, RiderProfileDocument } from '../riders/schemas/rider-profile.schema';
import { ApprovalStatus, Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(RiderProfile.name) private riderProfileModel: Model<RiderProfileDocument>,
    @InjectModel(Restaurant.name) private restaurantModel: Model<RestaurantDocument>,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new ConflictException('Email is already registered');

    const role = dto.role ?? Role.CUSTOMER;
    if (![Role.CUSTOMER, Role.RESTAURANT, Role.RIDER].includes(role as Role)) {
      throw new BadRequestException('Invalid role for registration');
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.userModel.create({
      fullName: dto.fullName,
      email: dto.email.toLowerCase(),
      phone: dto.phone,
      passwordHash,
      role,
      isActive: true,
      isVerified: false,
    });

    if (role === Role.RIDER) {
      await this.riderProfileModel.create({
        userId: user._id,
        phone: dto.phone,
        vehicleType: dto.vehicleType?.trim() || 'Bike',
        vehicleNumber: dto.vehicleNumber?.trim() || '',
        isAvailable: true,
        isActive: true,
      });
    }

    if (role === Role.RESTAURANT) {
      await this.createDefaultRestaurantProfile(user.id, dto.fullName, dto.phone);
    }

    const tokens = await this.issueTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return { user: this.safeUser(user), ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({ email: dto.email.toLowerCase() }).select('+passwordHash +refreshTokenHash');
    if (!user) throw new UnauthorizedException('Invalid email or password');
    if (!user.isActive) throw new UnauthorizedException('Account is inactive');

    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) throw new UnauthorizedException('Invalid email or password');

    // Backfill for legacy restaurant owners who signed up before auto-profile creation.
    if (user.role === Role.RESTAURANT) {
      const hasProfile = await this.restaurantModel.exists({ ownerId: user._id });
      if (!hasProfile) {
        await this.createDefaultRestaurantProfile(user.id, user.fullName, user.phone);
      }
    }

    const tokens = await this.issueTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return { user: this.safeUser(user), ...tokens };
  }

  async refresh(userId: string, refreshToken: string) {
    const user = await this.userModel.findById(userId).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash) throw new UnauthorizedException('Invalid refresh token');
    if (!user.isActive) throw new UnauthorizedException('Account is inactive');

    const ok = await argon2.verify(user.refreshTokenHash, refreshToken);
    if (!ok) throw new UnauthorizedException('Invalid refresh token');

    const tokens = await this.issueTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return { user: this.safeUser(user), ...tokens };
  }

  async logout(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, { refreshTokenHash: null });
    return { message: 'Logged out successfully' };
  }

  async getMe(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    return this.safeUser(user);
  }

  async forgotPassword(email: string) {
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    if (user) {
      // eslint-disable-next-line no-console
      console.log(`[forgot-password] Reset requested for ${email.toLowerCase()} (email delivery not configured in MVP)`);
    }
    return { message: 'If an account exists for this email, password reset instructions will be sent.' };
  }

  async resetPassword(_token: string, _newPassword: string) {
    throw new BadRequestException('Password reset via token is not configured in this MVP build. Please contact support.');
  }

  private async createDefaultRestaurantProfile(ownerId: string, fullName: string, phone: string) {
    const baseName = `${fullName.trim() || 'Restaurant'} Kitchen`.trim();
    const slug = await this.uniqueRestaurantSlug(baseName);
    await this.restaurantModel.create({
      ownerId,
      name: baseName,
      slug,
      description: '',
      address: '',
      phone,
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

  private async uniqueRestaurantSlug(name: string) {
    const base = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 70) || 'restaurant';
    let slug = base;
    let i = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const found = await this.restaurantModel.exists({ slug });
      if (!found) return slug;
      slug = `${base}-${i++}`;
    }
  }

  private async issueTokens(user: UserDocument): Promise<AuthTokens> {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET', 'change-me-access-secret'),
      expiresIn: this.config.get<string>('ACCESS_TOKEN_EXPIRY', '15m'),
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET', 'change-me-refresh-secret'),
      expiresIn: this.config.get<string>('REFRESH_TOKEN_EXPIRY', '7d'),
    });
    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(userId: string, refreshToken: string) {
    const hash = await argon2.hash(refreshToken);
    await this.userModel.findByIdAndUpdate(userId, { refreshTokenHash: hash });
  }

  safeUser(user: UserDocument) {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      isVerified: user.isVerified,
      profileImage: user.profileImage,
      createdAt: (user as any).createdAt,
    };
  }
}
