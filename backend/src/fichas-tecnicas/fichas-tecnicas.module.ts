import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FichasTecnicasController } from './fichas-tecnicas.controller';
import { FichasTecnicasService } from './fichas-tecnicas.service';
import { FichaTecnica } from './ficha-tecnica.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FichaTecnica])],
  controllers: [FichasTecnicasController],
  providers: [FichasTecnicasService],
})
export class FichasTecnicasModule {}
