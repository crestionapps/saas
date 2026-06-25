import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Product } from '../products/product.entity';

export enum AdaptationType {
  SFI = 'SFI',
  ORDER = 'ORDER',
}

export enum AdaptationLocation {
  HV = 'HV',
  LOJA = 'Loja',
}

export enum PaymentMethod {
  PP = 'PP',
  DPA = 'DPA',
  DPA_AA = 'DPA_AA',
}

export enum Financeira {
  CREDIBOM = 'Credibom',
  BBVA = 'BBVA',
  ABANCA = 'Abanca',
  AA = 'AA',
}

export enum PriceType {
  BILATERAL = 'BILATERAL',
  MONOAURAL = 'MONOAURAL',
}

@Entity('adaptations')
export class Adaptation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userId: number;

  @Column({ type: 'enum', enum: AdaptationType })
  type: AdaptationType;

  @Column({ type: 'date', nullable: true })
  sfiDate: string;

  @Column({ type: 'date', nullable: true })
  orderDate: string;

  @Column({ type: 'date', nullable: true })
  fittingDate: string;

  @Column({ length: 100 })
  clientId: string;

  @Column({ length: 200 })
  clientName: string;

  @Column({ type: 'enum', enum: AdaptationLocation })
  location: AdaptationLocation;

  @Column({ length: 200, nullable: true })
  storeName: string;

  @ManyToOne(() => Product, { eager: true })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column()
  productId: number;

  @Column({ type: 'enum', enum: PriceType, default: PriceType.BILATERAL })
  priceType: PriceType;

  @Column({ type: 'enum', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @Column({ type: 'enum', enum: Financeira, nullable: true })
  financeira: Financeira;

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

  @Column({ default: false })
  completed: boolean;

  @Column({ default: false })
  returned: boolean;

  @Column({ type: 'date', nullable: true })
  completionDate: string;

  @Column('text', { nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
