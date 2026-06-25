import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Product } from '../products/product.entity';

@Entity('devolucoes')
export class Devolucao {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userId: number;

  @Column()
  originalAdaptationId: number;

  @Column({ length: 100 })
  clientId: string;

  @Column({ length: 200 })
  clientName: string;

  @Column({ length: 50 })
  location: string;

  @Column({ length: 200, nullable: true })
  storeName: string;

  @ManyToOne(() => Product, { eager: true })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column()
  productId: number;

  @Column({ length: 20, default: 'BILATERAL' })
  priceType: string;

  @Column({ length: 20, default: 'PP' })
  paymentMethod: string;

  @Column({ length: 50, nullable: true })
  financeira: string;

  @Column({ default: 0 })
  installments: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  installmentValue: number;

  @Column({ default: 1 })
  paymentDay: number;

  @Column({ default: false })
  financed: boolean;

  @Column({ default: false })
  consolidation: boolean;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  consolidationValue: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  deviceValue: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  discount: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  totalValue: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  totalWithConsolidation: number;

  @Column('text', { nullable: true })
  notes: string;

  @Column({ length: 500, nullable: true })
  motivo: string;

  @CreateDateColumn()
  createdAt: Date;
}
