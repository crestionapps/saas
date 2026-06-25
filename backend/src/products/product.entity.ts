import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum DeviceType {
  RIC = 'ric',
  INTRA = 'intra',
  BTE = 'bte',
}

export enum PowerSource {
  RECHARGEABLE = 'recarregavel',
  BATTERY = 'pilhas',
}

export enum BatterySize {
  SIZE_10 = '10',
  SIZE_13 = '13',
  SIZE_312 = '312',
  SIZE_675 = '675',
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 200 })
  name: string;

  @Column('text', { nullable: true })
  description: string;

  @Column('decimal', { precision: 10, scale: 2 })
  bilateralPrice: number;

  @Column('decimal', { precision: 10, scale: 2 })
  monoauralPrice: number;

  @Column({
    type: 'enum',
    enum: DeviceType,
  })
  deviceType: DeviceType;

  @Column({
    type: 'enum',
    enum: PowerSource,
  })
  powerSource: PowerSource;

  @Column({
    type: 'enum',
    enum: BatterySize,
    nullable: true,
  })
  batterySize: BatterySize;

  @Column({ default: 0 })
  stock: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
