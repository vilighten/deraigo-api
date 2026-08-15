import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../rbac/decorators/roles.decorator';
import { ROLES } from '../../database/seeds/rbac.seed-data';

@Controller({ path: 'search', version: '1' })
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  @Get('admin')
  async searchAdmin(@Query('q') query: string) {
    return this.searchService.searchAdmin(query);
  }

  @Public()
  @Get('products')
  async searchProducts(
    @Query('q') query: string,
    @Query('categoryId') categoryId?: string,
    @Query('brandId') brandId?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
  ) {
    return this.searchService.searchProducts({
      query,
      categoryId,
      brandId,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
    });
  }

  @Public()
  @Get('blogs')
  async searchBlogs(@Query('q') query: string) {
    return this.searchService.searchBlogs(query);
  }
}
