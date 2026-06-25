import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { KpiRecord } from './kpi.entity';
import { CreateKpiDto } from './dto/create-kpi.dto';
import { UpdateKpiDto } from './dto/update-kpi.dto';
import { KpiQueryDto } from './dto/kpi-query.dto';

@Injectable()
export class KpiService {
  constructor(
    @InjectRepository(KpiRecord)
    private kpiRepository: Repository<KpiRecord>,
  ) {}

  private calcMetric(dto: { cnp: number; rit: number; nod: number; sales: number }): number {
    if (dto.sales === 0) return 0;
    return (dto.cnp + dto.rit + dto.nod + dto.sales) / dto.sales;
  }

  async create(dto: CreateKpiDto, currentUserId?: number) {
    const metric = this.calcMetric(dto);
    const record = this.kpiRepository.create({ ...dto, metric, userId: currentUserId });
    return this.kpiRepository.save(record);
  }

  async findAll(query: KpiQueryDto, currentUserId?: number, role?: string) {
    const baseWhere: any = {};

    if (query.startDate && query.endDate) {
      baseWhere.date = Between(query.startDate, query.endDate);
    } else if (query.startDate) {
      baseWhere.date = Between(query.startDate, query.startDate);
    }

    if (query.location) {
      baseWhere.location = query.location;
    }

    if (query.storeName) {
      baseWhere.storeName = query.storeName;
    }

    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    return this.kpiRepository.find({
      where,
      order: { date: 'DESC', createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const record = await this.kpiRepository.findOne({ where: { id } });
    if (!record) {
      throw new NotFoundException('Registo KPI não encontrado');
    }
    return record;
  }

  async update(id: number, dto: UpdateKpiDto) {
    const record = await this.findOne(id);
    const merged = { ...record, ...dto };
    const metric = this.calcMetric(merged);
    Object.assign(record, dto, { metric });
    return this.kpiRepository.save(record);
  }

  async remove(id: number) {
    const record = await this.findOne(id);
    return this.kpiRepository.remove(record);
  }

  async getCards(query: KpiQueryDto, currentUserId?: number, role?: string) {
    const records = await this.findAll(query, currentUserId, role);
    return this.aggregateCards(records);
  }

  async getDailyVolume(query: KpiQueryDto, currentUserId?: number, role?: string) {
    const records = await this.findAll(query, currentUserId, role);
    return this.aggregateDaily(records, query.period);
  }

  async getSummary(query: KpiQueryDto, currentUserId?: number, role?: string) {
    const records = await this.findAll(query, currentUserId, role);
    return this.aggregateSummary(records);
  }

  async getMapData(query: KpiQueryDto, currentUserId?: number, role?: string) {
    const records = await this.findAll(query, currentUserId, role);

    const hvTotal = records
      .filter((r) => r.location === 'HV')
      .reduce((s, r) => s + Number(r.nol) + Number(r.sales) + Number(r.cnp), 0);

    const lojaByStore: Record<string, { count: number; total: number }> = {};
    for (const r of records.filter((r) => r.location === 'Loja')) {
      const name = r.storeName || 'Loja';
      if (!lojaByStore[name]) lojaByStore[name] = { count: 0, total: 0 };
      lojaByStore[name].count++;
      lojaByStore[name].total += Number(r.nol) + Number(r.sales) + Number(r.cnp);
    }

    return {
      hv: { total: hvTotal, count: records.filter((r) => r.location === 'HV').length },
      lojas: Object.entries(lojaByStore).map(([store, data]) => ({
        store,
        ...data,
      })),
    };
  }

  private aggregateCards(records: KpiRecord[]) {
    const totalNol = records.reduce((s, r) => s + Number(r.nol), 0);
    const totalCnp = records.reduce((s, r) => s + Number(r.cnp), 0);
    const totalRit = records.reduce((s, r) => s + Number(r.rit), 0);
    const totalNod = records.reduce((s, r) => s + Number(r.nod), 0);
    const totalSales = records.reduce((s, r) => s + Number(r.sales), 0);
    const totalMetric =
      totalSales > 0 ? (totalCnp + totalRit + totalNod + totalSales) / totalSales : 0;
    const avgMetric =
      records.length > 0
        ? records.reduce((s, r) => s + Number(r.metric || 0), 0) / records.length
        : 0;
    const evaluations = totalNol + totalSales + totalCnp;

    return {
      totalRecords: records.length,
      totalNol,
      totalCnp,
      totalRit,
      totalNod,
      totalSales,
      totalMetric: parseFloat(totalMetric.toFixed(2)),
      avgMetric: parseFloat(avgMetric.toFixed(2)),
      evaluations,
    };
  }

  private aggregateDaily(records: KpiRecord[], period?: string) {
    const groups: Record<string, KpiRecord[]> = {};

    for (const r of records) {
      let key: string;
      if (period === 'week') {
        const d = new Date(r.date);
        const startOfWeek = new Date(d);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        key = startOfWeek.toISOString().split('T')[0];
      } else if (period === 'month') {
        key = r.date.slice(0, 7);
      } else {
        key = r.date;
      }

      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    }

    return Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([periodKey, recs]) => {
        const nol = recs.reduce((s, r) => s + Number(r.nol), 0);
        const cnp = recs.reduce((s, r) => s + Number(r.cnp), 0);
        const rit = recs.reduce((s, r) => s + Number(r.rit), 0);
        const nod = recs.reduce((s, r) => s + Number(r.nod), 0);
        const sales = recs.reduce((s, r) => s + Number(r.sales), 0);
        const metric = sales > 0 ? (cnp + rit + nod + sales) / sales : 0;
        const evaluations = nol + sales + cnp;

        return {
          period: periodKey,
          nol,
          cnp,
          rit,
          nod,
          sales,
          metric: parseFloat(metric.toFixed(2)),
          evaluations,
          records: recs.length,
        };
      });
  }

  private aggregateSummary(records: KpiRecord[]) {
    const byLocation = {
      HV: { count: 0, nol: 0, cnp: 0, rit: 0, nod: 0, sales: 0 },
      Loja: { count: 0, nol: 0, cnp: 0, rit: 0, nod: 0, sales: 0 },
    };

    for (const r of records) {
      const loc = r.location as 'HV' | 'Loja';
      byLocation[loc].count++;
      byLocation[loc].nol += Number(r.nol);
      byLocation[loc].cnp += Number(r.cnp);
      byLocation[loc].rit += Number(r.rit);
      byLocation[loc].nod += Number(r.nod);
      byLocation[loc].sales += Number(r.sales);
    }

    const totals = {
      count: records.length,
      nol: Object.values(byLocation).reduce((s, l) => s + l.nol, 0),
      cnp: Object.values(byLocation).reduce((s, l) => s + l.cnp, 0),
      rit: Object.values(byLocation).reduce((s, l) => s + l.rit, 0),
      nod: Object.values(byLocation).reduce((s, l) => s + l.nod, 0),
      sales: Object.values(byLocation).reduce((s, l) => s + l.sales, 0),
    };

    const totalMetric =
      totals.sales > 0
        ? (totals.cnp + totals.rit + totals.nod + totals.sales) / totals.sales
        : 0;

    return {
      locations: byLocation,
      totals: {
        ...totals,
        metric: parseFloat(totalMetric.toFixed(2)),
        evaluations: totals.nol + totals.sales + totals.cnp,
      },
    };
  }
}
