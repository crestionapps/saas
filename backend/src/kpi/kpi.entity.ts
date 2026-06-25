import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum KpiLocation {
  HV = 'HV',
  LOJA = 'Loja',
}

@Entity('kpi_records')
export class KpiRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userId: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'enum', enum: KpiLocation })
  location: KpiLocation;

  @Column({ length: 200, nullable: true })
  storeName: string;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  nol: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  cnp: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  rit: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  nod: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  sales: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  metric: number;

  @Column('text', { nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
