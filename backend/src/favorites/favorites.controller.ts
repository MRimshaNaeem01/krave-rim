import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { FavoritesService } from './favorites.service';

class AddFavoriteDto {
  @ApiProperty() @IsMongoId() restaurantId: string;
}

@ApiTags('Favorites')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CUSTOMER)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly service: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'List my favourite restaurants' })
  async list(@CurrentUser('userId') userId: string) {
    return { message: 'Favourites fetched', data: await this.service.list(userId) };
  }

  @Get('ids')
  @ApiOperation({ summary: 'List my favourite restaurant IDs' })
  async ids(@CurrentUser('userId') userId: string) {
    return { message: 'Favourite IDs fetched', data: await this.service.ids(userId) };
  }

  @Post()
  @ApiOperation({ summary: 'Save a restaurant as favourite' })
  async add(@CurrentUser('userId') userId: string, @Body() dto: AddFavoriteDto) {
    return { message: 'Restaurant saved', data: await this.service.add(userId, dto.restaurantId) };
  }

  @Post(':restaurantId/toggle')
  @ApiOperation({ summary: 'Toggle favourite for a restaurant' })
  async toggle(@CurrentUser('userId') userId: string, @Param('restaurantId') restaurantId: string) {
    const data = await this.service.toggle(userId, restaurantId);
    return { message: data.favorited ? 'Restaurant saved' : 'Restaurant removed from favourites', data };
  }

  @Delete(':restaurantId')
  @ApiOperation({ summary: 'Remove a favourite restaurant' })
  async remove(@CurrentUser('userId') userId: string, @Param('restaurantId') restaurantId: string) {
    return { message: 'Favourite removed', data: await this.service.remove(userId, restaurantId) };
  }
}
