import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../database/prisma/prisma.service';

@ApiTags('Locations')
@Controller({ path: 'locations', version: '1' })
export class LocationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('countries')
  findCountries() {
    return this.prisma.country.findMany({ orderBy: { name: 'asc' } });
  }

  @Public()
  @Get('states')
  findStates(@Query('countryId') countryId: string) {
    return this.prisma.state.findMany({
      where: { countryId },
      orderBy: { name: 'asc' },
    });
  }

  @Public()
  @Get('cities')
  findCities(@Query('stateId') stateId: string) {
    return this.prisma.city.findMany({
      where: { stateId },
      orderBy: { name: 'asc' },
    });
  }
}
