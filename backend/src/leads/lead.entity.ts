import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { LeadContact } from './lead-contact.entity';

export enum LeadLocation {
  HV = 'HV',
  LOJA = 'Loja',
}

@Entity('leads')
export class Lead {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userId: number;

  @Column({ length: 100 })
  clientId: string;

  @Column({ length: 200 })
  name: string;

  @Column({ type: 'enum', enum: LeadLocation })
  location: LeadLocation;

  @Column({ length: 200, nullable: true })
  storeName: string;

  @Column({ default: false })
  everContacted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => LeadContact, (contact) => contact.lead, {
    cascade: true,
    eager: true,
  })
  contacts: LeadContact[];
}
