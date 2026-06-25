import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import { Lead } from './lead.entity';
import { LeadContact } from './lead-contact.entity';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { CreateContactDto } from './dto/create-contact.dto';
import { LeadQueryDto } from './dto/lead-query.dto';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead)
    private leadsRepository: Repository<Lead>,
    @InjectRepository(LeadContact)
    private contactsRepository: Repository<LeadContact>,
  ) {}

  async create(dto: CreateLeadDto, currentUserId?: number) {
    const lead = this.leadsRepository.create({ ...dto, userId: currentUserId });

    lead.contacts = [
      this.contactsRepository.create({
        date: new Date().toISOString().split('T')[0],
        observations: 'criação',
      }),
    ];

    return this.leadsRepository.save(lead);
  }

  async findAll(query: LeadQueryDto, currentUserId?: number, role?: string) {
    const baseWhere: any = {};

    if (query.search) {
      baseWhere.name = Like(`%${query.search}%`);
    }

    if (query.startDate && query.endDate) {
      baseWhere.createdAt = Between(
        new Date(query.startDate),
        new Date(query.endDate + 'T23:59:59.999Z'),
      );
    } else if (query.startDate) {
      baseWhere.createdAt = Between(
        new Date(query.startDate),
        new Date(),
      );
    }

    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    return this.leadsRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const lead = await this.leadsRepository.findOne({
      where: { id },
      relations: { contacts: true },
      order: { contacts: { date: 'DESC' } },
    });
    if (!lead) {
      throw new NotFoundException('Cliente provável não encontrado');
    }
    return lead;
  }

  async update(id: number, dto: UpdateLeadDto) {
    const lead = await this.findOne(id);
    Object.assign(lead, dto);
    return this.leadsRepository.save(lead);
  }

  async remove(id: number) {
    const lead = await this.findOne(id);
    return this.leadsRepository.remove(lead);
  }

  async addContact(leadId: number, dto: CreateContactDto) {
    const lead = await this.findOne(leadId);
    const contact = this.contactsRepository.create({
      ...dto,
      leadId: lead.id,
    });
    return this.contactsRepository.save(contact);
  }

  async getReport(query: LeadQueryDto, currentUserId?: number, role?: string) {
    const baseWhere: any = {};

    if (query.search) {
      baseWhere.name = Like(`%${query.search}%`);
    }

    if (query.startDate && query.endDate) {
      baseWhere.createdAt = Between(
        new Date(query.startDate),
        new Date(query.endDate + 'T23:59:59.999Z'),
      );
    }

    const where = role !== 'admin' && currentUserId
      ? { ...baseWhere, userId: currentUserId }
      : baseWhere;
    const leads = await this.leadsRepository.find({ where });

    const period = query.period || 'month';
    const groups: Record<string, number> = {};

    for (const lead of leads) {
      const d = new Date(lead.createdAt);
      let key: string;

      switch (period) {
        case 'year':
          key = d.getFullYear().toString();
          break;
        case 'month':
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'week': {
          const startOfWeek = new Date(d);
          const day = d.getDay();
          const diff = d.getDate() - day + (day === 0 ? -6 : 1);
          startOfWeek.setDate(diff);
          key = startOfWeek.toISOString().split('T')[0];
          break;
        }
        default:
          key = d.toISOString().split('T')[0];
      }

      groups[key] = (groups[key] || 0) + 1;
    }

    const sorted = Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, count]) => ({ period, count }));

    return {
      total: leads.length,
      period,
      data: sorted,
    };
  }
}
