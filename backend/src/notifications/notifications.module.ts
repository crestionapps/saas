import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { Notification } from './notification.entity';
import { AlertRule } from './alert-rule.entity';
import { Adaptation } from '../adaptations/adaptation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Notification, AlertRule, Adaptation])],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}
