import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, LessThanOrEqual, MoreThanOrEqual, In } from 'typeorm';
import { Adaptation, Financeira } from './adaptation.entity';
import { Product } from '../products/product.entity';
import { CreateAdaptationDto } from './dto/create-adaptation.dto';
import { UpdateAdaptationDto } from './dto/update-adaptation.dto';

@Injectable()
export class AdaptationsService {
  constructor(
    @InjectRepository(Adaptation)
    private adaptationsRepository: Repository<Adaptation>,
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) {}

  private calcValues(dto: Partial<CreateAdaptationDto>) {
    const deviceValue = dto.deviceValue || 0;
    const discount = dto.discount || 0;
    const totalValue = deviceValue - discount;
    const consolidationValue = dto.consolidation ? (dto.consolidationValue || 0) : 0;
    const totalWithConsolidation = totalValue + consolidationValue;
    return { deviceValue, discount, totalValue, totalWithConsolidation };
  }

  async create(dto: CreateAdaptationDto, currentUserId?: number) {
    const product = await this.productsRepository.findOne({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    const finalDto = { ...dto };
    if (!finalDto.deviceValue) {
      finalDto.deviceValue = finalDto.priceType === 'MONOAURAL'
        ? Number(product.monoauralPrice)
        : Number(product.bilateralPrice);
    }
    const values = this.calcValues(finalDto);
    const adaptation = this.adaptationsRepository.create({
      ...finalDto,
      ...values,
      userId: currentUserId,
    });

    return this.adaptationsRepository.save(adaptation);
  }

  async findAll(filters: {
    search?: string;
    completed?: boolean;
    financed?: boolean;
    financeira?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    period?: 'week' | 'month' | 'year';
  }, currentUserId?: number, role?: string) {
    const commonWhere: any = {};

    if (filters.completed !== undefined) {
      commonWhere.completed = filters.completed;
    }

    if (filters.financed !== undefined) {
      commonWhere.financed = filters.financed;
    }

    if (filters.financeira) {
      commonWhere.financeira = filters.financeira as Financeira;
    }

    if (filters.location) {
      commonWhere.location = filters.location;
    }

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
      return this.adaptationsRepository.find({
        where,
        order: { createdAt: 'DESC' },
        relations: ['product'],
      });
    }

    const where = role !== 'admin' && currentUserId
      ? { ...commonWhere, userId: currentUserId }
      : commonWhere;
    return this.adaptationsRepository.find({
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

    const baseWhere: any = { createdAt: Between(start, end), returned: false };
    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    const adaptations = await this.adaptationsRepository.find({ where });

    const count = adaptations.length;
    let totalSemConsolidacao = 0;
    let totalComConsolidacao = 0;

    for (const a of adaptations) {
      totalSemConsolidacao += Number(a.totalValue);
      totalComConsolidacao += Number(a.totalWithConsolidation);
    }

    totalSemConsolidacao = parseFloat(totalSemConsolidacao.toFixed(2));
    totalComConsolidacao = parseFloat(totalComConsolidacao.toFixed(2));
    const totalSemIva = parseFloat((totalSemConsolidacao / 1.06).toFixed(2));

    return {
      count,
      totalSemConsolidacao,
      totalComConsolidacao,
      totalSemIva,
    };
  }

  async findOne(id: number) {
    const adaptation = await this.adaptationsRepository.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!adaptation) {
      throw new NotFoundException('Adaptação não encontrada');
    }
    return adaptation;
  }

  async update(id: number, dto: UpdateAdaptationDto) {
    const adaptation = await this.findOne(id);
    const merged = { ...adaptation, ...dto };
    if (dto.productId && !dto.deviceValue) {
      const product = await this.productsRepository.findOne({
        where: { id: dto.productId },
      });
      if (product) {
        merged.deviceValue = dto.priceType === 'MONOAURAL'
          ? Number(product.monoauralPrice)
          : Number(product.bilateralPrice);
      }
    }
    const values = this.calcValues(merged);
    Object.assign(adaptation, dto, values);
    return this.adaptationsRepository.save(adaptation);
  }

  async remove(id: number) {
    const adaptation = await this.findOne(id);
    return this.adaptationsRepository.remove(adaptation);
  }
}
