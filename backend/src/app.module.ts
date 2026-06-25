import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ClientsModule } from './clients/clients.module';
import { ProductsModule } from './products/products.module';
import { DealsModule } from './deals/deals.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LeadsModule } from './leads/leads.module';
import { KpiModule } from './kpi/kpi.module';
import { AdaptationsModule } from './adaptations/adaptations.module';
import { DevolucoesModule } from './devolucoes/devolucoes.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FichasTecnicasModule } from './fichas-tecnicas/fichas-tecnicas.module';
import { MarketingModule } from './marketing/marketing.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'crm_user',
      password: 'crm_pass',
      database: 'crm_sales',
      autoLoadEntities: true,
      synchronize: true,
    }),
    AuthModule,
    ClientsModule,
    ProductsModule,
    DealsModule,
    DashboardModule,
    LeadsModule,
    KpiModule,
    AdaptationsModule,
    DevolucoesModule,
    NotificationsModule,
    FichasTecnicasModule,
    MarketingModule,
  ],
})
export class AppModule {}
