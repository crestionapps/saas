import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DevolucoesController } from './devolucoes.controller';
import { DevolucoesService } from './devolucoes.service';
import { Devolucao } from './devolucao.entity';
import { Adaptation } from '../adaptations/adaptation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Devolucao, Adaptation])],
  controllers: [DevolucoesController],
  providers: [DevolucoesService],
})
export class DevolucoesModule {}
