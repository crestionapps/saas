import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import { Devolucao } from './devolucao.entity';
import { Adaptation } from '../adaptations/adaptation.entity';
import { CreateDevolucaoDto } from './dto/create-devolucao.dto';

@Injectable()
export class DevolucoesService {
  constructor(
    @InjectRepository(Devolucao)
    private devolucoesRepository: Repository<Devolucao>,
    @InjectRepository(Adaptation)
    private adaptationsRepository: Repository<Adaptation>,
  ) {}

  async createFromAdaptation(dto: CreateDevolucaoDto, currentUserId?: number) {
    const adaptation = await this.adaptationsRepository.findOne({
      where: { id: dto.originalAdaptationId },
      relations: ['product'],
    });
    if (!adaptation) {
      throw new NotFoundException('Adaptação não encontrada');
    }

    const devolucao = this.devolucoesRepository.create({
      originalAdaptationId: dto.originalAdaptationId,
      clientId: adaptation.clientId,
      clientName: adaptation.clientName,
      location: adaptation.location,
      storeName: adaptation.storeName,
      productId: adaptation.productId,
      priceType: adaptation.priceType,
      paymentMethod: adaptation.paymentMethod,
      financeira: adaptation.financeira,
      installments: adaptation.installments,
      installmentValue: Number(adaptation.installmentValue),
      paymentDay: adaptation.paymentDay,
      financed: adaptation.financed,
      consolidation: adaptation.consolidation,
      consolidationValue: Number(adaptation.consolidationValue),
      deviceValue: Number(adaptation.deviceValue),
      discount: Number(adaptation.discount),
      totalValue: Number(adaptation.totalValue),
      totalWithConsolidation: Number(adaptation.totalWithConsolidation),
      notes: dto.notes || adaptation.notes,
      motivo: dto.motivo,
      userId: currentUserId,
    });

    adaptation.returned = true;
    await this.adaptationsRepository.save(adaptation);

    return this.devolucoesRepository.save(devolucao);
  }

  async findAll(filters: {
    search?: string;
    startDate?: string;
    endDate?: string;
    period?: 'week' | 'month' | 'year';
  }, currentUserId?: number, role?: string) {
    const commonWhere: any = {};

    if (filters.startDate || filters.endDate || filters.period) {
      let start: Date;
      let end: Date;

      if (filters.startDate && filters.endDate) {
        start = new Date(filters.startDate);
        end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
      } else {
        const now = new Date();
        if (filters.period === 'week') {
          const dayOfWeek = now.getDay();
          const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
          start = new Date(now.getFullYear(), now.getMonth(), diff);
          end = new Date(now.getFullYear(), now.getMonth(), diff + 5);
          end.setHours(23, 59, 59, 999);
        } else if (filters.period === 'year') {
          start = new Date(now.getFullYear(), 0, 1);
          end = new Date(now.getFullYear(), 11, 31);
          end.setHours(23, 59, 59, 999);
        } else {
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          end.setHours(23, 59, 59, 999);
        }
      }

      commonWhere.createdAt = Between(start, end);
    }

    if (filters.search) {
      const baseWhere = [
        { ...commonWhere, clientName: Like(`%${filters.search}%`) },
        { ...commonWhere, clientId: Like(`%${filters.search}%`) },
      ];
      const where = role !== 'admin' && currentUserId
        ? baseWhere.map(w => ({ ...w, userId: currentUserId }))
        : baseWhere;
      return this.devolucoesRepository.find({
        where,
        order: { createdAt: 'DESC' },
        relations: ['product'],
      });
    }

    const where = role !== 'admin' && currentUserId
      ? { ...commonWhere, userId: currentUserId }
      : commonWhere;
    return this.devolucoesRepository.find({
      where,
      order: { createdAt: 'DESC' },
      relations: ['product'],
    });
  }

  async getStats(filters: {
    startDate?: string;
    endDate?: string;
    period?: 'week' | 'month' | 'year';
  }, currentUserId?: number, role?: string) {
    let start: Date;
    let end: Date;

    if (filters.startDate && filters.endDate) {
      start = new Date(filters.startDate);
      end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
    } else {
      const now = new Date();
      if (filters.period === 'week') {
        const dayOfWeek = now.getDay();
        const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        start = new Date(now.getFullYear(), now.getMonth(), diff);
        end = new Date(now.getFullYear(), now.getMonth(), diff + 5);
        end.setHours(23, 59, 59, 999);
      } else if (filters.period === 'year') {
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31);
        end.setHours(23, 59, 59, 999);
      } else {
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        end.setHours(23, 59, 59, 999);
      }
    }

    const baseWhere: any = { createdAt: Between(start, end) };
    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    const devolucoes = await this.devolucoesRepository.find({ where });

    const count = devolucoes.length;
    let totalSemConsolidacao = 0;
    let totalComConsolidacao = 0;

    for (const d of devolucoes) {
      totalSemConsolidacao += Number(d.totalValue);
      totalComConsolidacao += Number(d.totalWithConsolidation);
    }

    totalSemConsolidacao = parseFloat(totalSemConsolidacao.toFixed(2));
    totalComConsolidacao = parseFloat(totalComConsolidacao.toFixed(2));
    const totalSemIva = parseFloat((totalSemConsolidacao / 1.06).toFixed(2));

    return { count, totalSemConsolidacao, totalComConsolidacao, totalSemIva };
  }

  async findOne(id: number) {
    const devolucao = await this.devolucoesRepository.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!devolucao) {
      throw new NotFoundException('Devolução não encontrada');
    }
    return devolucao;
  }

  async remove(id: number) {
    const devolucao = await this.findOne(id);
    const adaptation = await this.adaptationsRepository.findOne({
      where: { id: devolucao.originalAdaptationId },
    });
    if (adaptation) {
      adaptation.returned = false;
      await this.adaptationsRepository.save(adaptation);
    }
    return this.devolucoesRepository.remove(devolucao);
  }
}
