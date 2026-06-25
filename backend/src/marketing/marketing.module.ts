import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MarketingController } from './marketing.controller';
import { MarketingService } from './marketing.service';
import { Marketing } from './marketing.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Marketing])],
  controllers: [MarketingController],
  providers: [MarketingService],
})
export class MarketingModule {}
