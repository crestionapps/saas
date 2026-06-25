import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal, DealStage } from '../deals/deal.entity';
import { Client } from '../clients/client.entity';
import { Product } from '../products/product.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Deal)
    private dealsRepository: Repository<Deal>,
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) {}

  async getStats(currentUserId?: number, role?: string) {
    const userFilter = role !== 'admin' && currentUserId
      ? { userId: currentUserId }
      : {};

    const totalClients = await this.clientsRepository.count({ where: userFilter });
    const totalProducts = await this.productsRepository.count();

    const deals = await this.dealsRepository.find({ where: userFilter });
    const totalDeals = deals.length;

    const wonDeals = deals.filter((d) => d.stage === DealStage.WON);
    const totalRevenue = wonDeals.reduce(
      (sum, d) => sum + Number(d.value),
      0,
    );

    const stagesCount: Record<string, number> = {};
    for (const stage of Object.values(DealStage)) {
      stagesCount[stage] = deals.filter((d) => d.stage === stage).length;
    }

    const dealsByStage = Object.entries(stagesCount).map(
      ([stage, count]) => ({
        stage,
        count,
      }),
    );

    return {
      totalClients,
      totalProducts,
      totalDeals,
      totalRevenue,
      dealsByStage,
    };
  }
}
