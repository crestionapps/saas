import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { FichaTecnica } from './ficha-tecnica.entity';

@Injectable()
export class FichasTecnicasService {
  constructor(
    @InjectRepository(FichaTecnica)
    private repo: Repository<FichaTecnica>,
  ) {}

  async create(dto: Partial<FichaTecnica>) {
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
    if (!record) throw new NotFoundException('Ficha técnica não encontrada');
    return record;
  }

  async update(id: number, dto: Partial<FichaTecnica>) {
    const record = await this.findOne(id);
    Object.assign(record, dto);
    return this.repo.save(record);
  }

  async remove(id: number) {
    const record = await this.findOne(id);
    return this.repo.remove(record);
  }
}
