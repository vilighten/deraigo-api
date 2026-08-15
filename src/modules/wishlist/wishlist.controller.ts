import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { WishlistService } from './wishlist.service';
import { Roles } from '../../core/rbac/decorators/roles.decorator';

@ApiTags('Wishlist')
@ApiBearerAuth('access-token')
@Controller({ path: 'wishlist', version: '1' })
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  @ApiOperation({ summary: "Get the current user's wishlist" })
  findAll(@CurrentUser('sub') userId: string) {
    return this.wishlistService.findAll(userId);
  }

  @Post(':productId')
  @ApiOperation({ summary: 'Add a product to the wishlist' })
  add(
    @CurrentUser('sub') userId: string,
    @Param('productId') productId: string,
  ) {
    return this.wishlistService.add(userId, productId);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Remove a product from the wishlist' })
  remove(
    @CurrentUser('sub') userId: string,
    @Param('productId') productId: string,
  ) {
    return this.wishlistService.remove(userId, productId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('user/:userId')
  @ApiOperation({ summary: "List a specific user's wishlist (admin)" })
  findForUser(@Param('userId') userId: string) {
    return this.wishlistService.findAll(userId);
  }
}
