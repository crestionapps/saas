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
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { KpiService } from './kpi.service';
import { CreateKpiDto } from './dto/create-kpi.dto';
import { UpdateKpiDto } from './dto/update-kpi.dto';
import { KpiQueryDto } from './dto/kpi-query.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('kpi')
@UseGuards(JwtAuthGuard)
export class KpiController {
  constructor(private kpiService: KpiService) {}

  @Post()
  create(@Body() dto: CreateKpiDto, @CurrentUser() user: any) {
    return this.kpiService.create(dto, user.id);
  }

  @Get()
  findAll(@Query() query: KpiQueryDto, @CurrentUser() user?: any) {
    return this.kpiService.findAll(query, user?.id, user?.role);
  }

  @Get('cards')
  getCards(@Query() query: KpiQueryDto, @CurrentUser() user?: any) {
    return this.kpiService.getCards(query, user?.id, user?.role);
  }

  @Get('daily')
  getDailyVolume(@Query() query: KpiQueryDto, @CurrentUser() user?: any) {
    return this.kpiService.getDailyVolume(query, user?.id, user?.role);
  }

  @Get('summary')
  getSummary(@Query() query: KpiQueryDto, @CurrentUser() user?: any) {
    return this.kpiService.getSummary(query, user?.id, user?.role);
  }

  @Get('map')
  getMapData(@Query() query: KpiQueryDto, @CurrentUser() user?: any) {
    return this.kpiService.getMapData(query, user?.id, user?.role);
  }

  @Get('export')
  async export(@Query() query: KpiQueryDto, @Res() res: Response, @CurrentUser() user?: any) {
    const records = await this.kpiService.findAll(query, user?.id, user?.role);

    const csv = [
      'Data,Local,Loja,NOL,CNP,RIT,NOD,Sales,Métrica,Notas',
      ...records.map(
        (r) =>
          `${r.date},${r.location},${r.storeName || ''},${r.nol},${r.cnp},${r.rit},${r.nod},${r.sales},${r.metric || ''},"${(r.notes || '').replace(/"/g, '""')}"`,
      ),
    ].join('\n');

    const bom = '\uFEFF';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=kpi_export.csv');
    res.send(bom + csv);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.kpiService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateKpiDto) {
    return this.kpiService.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.kpiService.remove(+id);
  }
}
