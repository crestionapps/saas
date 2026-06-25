import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Marketing } from './marketing.entity';

@Injectable()
export class MarketingService {
  constructor(
    @InjectRepository(Marketing)
    private repo: Repository<Marketing>,
  ) {}

  async create(dto: Partial<Marketing>) {
    const record = this.repo.create(dto);
    return this.repo.save(record);
  }

  async findAll(search?: string) {
    if (search) {
      return this.repo.find({
        where: [
          { name: Like(`%${search}%`) },
          { description: Like(`%${search}%`) },
        ],
        order: { createdAt: 'DESC' },
      });
    }
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const record = await this.repo.findOne({ where: { id } });
    if (!record) throw new NotFoundException('Registo de marketing não encontrado');
    return record;
  }

  async update(id: number, dto: Partial<Marketing>) {
    const record = await this.findOne(id);
    Object.assign(record, dto);
    return this.repo.save(record);
  }

  async remove(id: number) {
    const record = await this.findOne(id);
    return this.repo.remove(record);
  }
}
