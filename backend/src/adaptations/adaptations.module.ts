import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdaptationsController } from './adaptations.controller';
import { AdaptationsService } from './adaptations.service';
import { Adaptation } from './adaptation.entity';
import { Product } from '../products/product.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Adaptation, Product])],
  controllers: [AdaptationsController],
  providers: [AdaptationsService],
  exports: [AdaptationsService],
})
export class AdaptationsModule {}
