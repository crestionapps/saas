import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Client } from './client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,
  ) {}

  async create(dto: CreateClientDto, currentUserId?: number) {
    const client = this.clientsRepository.create({ ...dto, userId: currentUserId });
    return this.clientsRepository.save(client);
  }

  async findAll(search?: string, currentUserId?: number, role?: string) {
    if (search) {
      const baseWhere = [
        { name: Like(`%${search}%`) },
        { email: Like(`%${search}%`) },
        { company: Like(`%${search}%`) },
      ];
      const where = role !== 'admin' && currentUserId
        ? baseWhere.map(w => ({ ...w, userId: currentUserId }))
        : baseWhere;
      return this.clientsRepository.find({ where, order: { createdAt: 'DESC' } });
    }
    const where = role !== 'admin' && currentUserId
      ? { userId: currentUserId }
      : {};
    return this.clientsRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const client = await this.clientsRepository.findOne({
      where: { id },
      relations: ['deals'],
    });
    if (!client) {
      throw new NotFoundException('Cliente não encontrado');
    }
    return client;
  }

  async update(id: number, dto: UpdateClientDto) {
    const client = await this.findOne(id);
    Object.assign(client, dto);
    return this.clientsRepository.save(client);
  }

  async remove(id: number) {
    const client = await this.findOne(id);
    return this.clientsRepository.remove(client);
  }
}
