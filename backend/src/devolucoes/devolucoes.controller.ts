import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { DevolucoesService } from './devolucoes.service';
import { CreateDevolucaoDto } from './dto/create-devolucao.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('devolucoes')
@UseGuards(JwtAuthGuard)
export class DevolucoesController {
  constructor(private devolucoesService: DevolucoesService) {}

  @Post()
  create(@Body() dto: CreateDevolucaoDto, @CurrentUser() user: any) {
    return this.devolucoesService.createFromAdaptation(dto, user.id);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('period') period?: 'week' | 'month' | 'year',
    @CurrentUser() user?: any,
  ) {
    return this.devolucoesService.findAll({ search, startDate, endDate, period }, user?.id, user?.role);
  }

  @Get('stats')
  getStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('period') period?: 'week' | 'month' | 'year',
    @CurrentUser() user?: any,
  ) {
    return this.devolucoesService.getStats({ startDate, endDate, period }, user?.id, user?.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.devolucoesService.findOne(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.devolucoesService.remove(+id);
  }
}
