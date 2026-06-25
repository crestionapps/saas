import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  alertRuleId: number;

  @Column('text')
  message: string;

  @Column({ nullable: true })
  referenceId: number;

  @Column({ length: 100, nullable: true })
  referenceType: string;

  @Column({ default: false })
  read: boolean;

  @Column({ default: false })
  dismissed: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
