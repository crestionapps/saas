import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal, DealStage } from './deal.entity';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

@Injectable()
export class DealsService {
  constructor(
    @InjectRepository(Deal)
    private dealsRepository: Repository<Deal>,
  ) {}

  async create(dto: CreateDealDto, currentUserId?: number) {
    const deal = this.dealsRepository.create({ ...dto, userId: currentUserId });
    return this.dealsRepository.save(deal);
  }

  async findAll(stage?: DealStage, currentUserId?: number, role?: string) {
    const baseWhere: any = {};
    if (stage) {
      baseWhere.stage = stage;
    }
    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    return this.dealsRepository.find({
      where,
      order: { updatedAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const deal = await this.dealsRepository.findOne({ where: { id } });
    if (!deal) {
      throw new NotFoundException('Negócio não encontrado');
    }
    return deal;
  }

  async update(id: number, dto: UpdateDealDto) {
    const deal = await this.findOne(id);
    Object.assign(deal, dto);
    return this.dealsRepository.save(deal);
  }

  async updateStage(id: number, stage: DealStage) {
    const deal = await this.findOne(id);
    deal.stage = stage;
    return this.dealsRepository.save(deal);
  }

  async remove(id: number) {
    const deal = await this.findOne(id);
    return this.dealsRepository.remove(deal);
  }

  async getKanban(currentUserId?: number, role?: string) {
    const stages = Object.values(DealStage);
    const where = role !== 'admin' && currentUserId
      ? { userId: currentUserId }
      : {};
    const deals = await this.dealsRepository.find({
      where,
      order: { updatedAt: 'DESC' },
    });

    const kanban: Record<string, Deal[]> = {};
    for (const stage of stages) {
      kanban[stage] = deals.filter((d) => d.stage === stage);
    }
    return kanban;
  }
}
