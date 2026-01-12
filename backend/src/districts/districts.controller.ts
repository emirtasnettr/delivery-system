import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { DistrictsService } from './districts.service';
import { CreateDistrictDto } from './dto/create-district.dto';
import { UpdateDistrictDto } from './dto/update-district.dto';
import { CreateDistrictPriceDto } from './dto/create-district-price.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('districts')
export class DistrictsController {
  constructor(private readonly districtsService: DistrictsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() createDistrictDto: CreateDistrictDto) {
    return this.districtsService.create(createDistrictDto);
  }

  @Get()
  findAll(@Query('activeOnly') activeOnly?: string) {
    return this.districtsService.findAll(activeOnly === 'true');
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  findOne(@Param('id') id: string) {
    return this.districtsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateDistrictDto: UpdateDistrictDto) {
    return this.districtsService.update(id, updateDistrictDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.districtsService.remove(id);
  }

  @Patch(':id/toggle-active')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  toggleActive(@Param('id') id: string) {
    return this.districtsService.toggleActive(id);
  }

  // District Prices endpoints
  @Get('prices/all')
  getAllPrices() {
    return this.districtsService.getAllPrices();
  }

  @Get('prices/:fromDistrictName/:toDistrictName')
  getPriceByNames(
    @Param('fromDistrictName') fromDistrictName: string,
    @Param('toDistrictName') toDistrictName: string,
  ) {
    return this.districtsService.getPriceByNames(fromDistrictName, toDistrictName);
  }

  @Post('prices')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createOrUpdatePrice(@Body() createDistrictPriceDto: CreateDistrictPriceDto) {
    return this.districtsService.createOrUpdatePriceByName(
      createDistrictPriceDto.fromDistrictName,
      createDistrictPriceDto.toDistrictName,
      createDistrictPriceDto.price,
    );
  }

  @Delete('prices/:fromDistrictName/:toDistrictName')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  deletePrice(
    @Param('fromDistrictName') fromDistrictName: string,
    @Param('toDistrictName') toDistrictName: string,
  ) {
    return this.districtsService.deletePriceByNames(fromDistrictName, toDistrictName);
  }

  @Patch('prices/bulk-update')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  bulkUpdatePrices(@Body() body: { percentage: number }) {
    return this.districtsService.updateAllPricesByPercentage(body.percentage);
  }
}
