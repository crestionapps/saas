import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Deal } from '../deals/deal.entity';
import { Client } from '../clients/client.entity';
import { Product } from '../products/product.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, Client, Product])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
