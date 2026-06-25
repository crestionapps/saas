import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdaptationsService } from './adaptations.service';
import { CreateAdaptationDto } from './dto/create-adaptation.dto';
import { UpdateAdaptationDto } from './dto/update-adaptation.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('adaptations')
@UseGuards(JwtAuthGuard)
export class AdaptationsController {
  constructor(private adaptationsService: AdaptationsService) {}

  @Post()
  create(@Body() dto: CreateAdaptationDto, @CurrentUser() user: any) {
    return this.adaptationsService.create(dto, user.id);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('completed') completed?: string,
    @Query('financed') financed?: string,
    @Query('financeira') financeira?: string,
    @Query('location') location?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('period') period?: 'week' | 'month' | 'year',
    @CurrentUser() user?: any,
  ) {
    return this.adaptationsService.findAll({
      search,
      completed: completed !== undefined ? completed === 'true' : undefined,
      financed: financed !== undefined ? financed === 'true' : undefined,
      financeira,
      location,
      startDate,
      endDate,
      period,
    }, user?.id, user?.role);
  }

  @Get('stats')
  getStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('period') period?: 'week' | 'month' | 'year',
    @CurrentUser() user?: any,
  ) {
    return this.adaptationsService.getStats({ startDate, endDate, period }, user?.id, user?.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.adaptationsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAdaptationDto) {
    return this.adaptationsService.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adaptationsService.remove(+id);
  }
}
