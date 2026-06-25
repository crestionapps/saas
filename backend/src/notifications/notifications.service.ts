import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Notification } from './notification.entity';
import { AlertRule } from './alert-rule.entity';
import { Adaptation } from '../adaptations/adaptation.entity';

@Injectable()
export class NotificationsService implements OnModuleInit {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
    @InjectRepository(AlertRule)
    private alertRulesRepository: Repository<AlertRule>,
    @InjectRepository(Adaptation)
    private adaptationsRepository: Repository<Adaptation>,
  ) {}

  async onModuleInit() {
    const count = await this.alertRulesRepository.count();
    if (count === 0) {
      const defaults = [
        { name: 'Adaptação não concluída', description: 'Notifica quando uma adaptação não é concluída após 1 dia', entityType: 'adaptation', condition: 'not_completed', daysThreshold: 1 },
        { name: 'Adaptação financiada sem conclusão', description: 'Notifica quando uma adaptação financiada não é concluída após 2 dias', entityType: 'adaptation', condition: 'financiado', daysThreshold: 2 },
        { name: 'Order sem data de fitting', description: 'Notifica quando uma Order não tem data de fitting após 10 dias', entityType: 'adaptation', condition: 'order_no_fitting', daysThreshold: 10 },
      ];
      for (const rule of defaults) {
        await this.alertRulesRepository.save(this.alertRulesRepository.create(rule));
      }
    }
  }

  async checkAndCreate() {
    const rules = await this.alertRulesRepository.find({ where: { enabled: true } });
    const created: Notification[] = [];

    for (const rule of rules) {
      const existing = await this.notificationsRepository.find({
        where: { alertRuleId: rule.id },
        order: { createdAt: 'DESC' },
        take: 100,
      });
      const existingRefs = new Set(existing.map((n) => n.referenceId));

      let adaptations: Adaptation[] = [];

      const now = new Date();
      const thresholdDate = new Date(now.getTime() - rule.daysThreshold * 24 * 60 * 60 * 1000);

      if (rule.condition === 'not_completed') {
        adaptations = await this.adaptationsRepository.find({
          where: {
            completed: false,
            returned: false,
            createdAt: LessThan(thresholdDate),
          },
        });
      } else if (rule.condition === 'financiado') {
        adaptations = await this.adaptationsRepository.find({
          where: {
            financed: true,
            completed: false,
            returned: false,
            createdAt: LessThan(thresholdDate),
          },
        });
      } else if (rule.condition === 'order_no_fitting') {
        adaptations = await this.adaptationsRepository.find({
          where: {
            type: 'ORDER' as any,
            fittingDate: null as any,
            completed: false,
            returned: false,
            createdAt: LessThan(thresholdDate),
          },
        });
      }

      for (const adapt of adaptations) {
        if (existingRefs.has(adapt.id)) continue;

        let message = rule.name;
        if (rule.condition === 'not_completed') {
          message = `Adaptação #${adapt.id} (${adapt.clientName}) não foi concluída após ${rule.daysThreshold} dia(s)`;
        } else if (rule.condition === 'financiado') {
          message = `Adaptação #${adapt.id} (${adapt.clientName}) financiada há ${rule.daysThreshold} dia(s) sem conclusão`;
        } else if (rule.condition === 'order_no_fitting') {
          message = `Order #${adapt.id} (${adapt.clientName}) sem data de fitting há ${rule.daysThreshold} dia(s)`;
        }

        const notification = this.notificationsRepository.create({
          alertRuleId: rule.id,
          message,
          referenceId: adapt.id,
          referenceType: 'adaptation',
        });
        const saved = await this.notificationsRepository.save(notification);
        created.push(saved);
      }
    }

    return created;
  }

  async findAll(onlyActive = true) {
    const where: any = {};
    if (onlyActive) {
      where.dismissed = false;
    }
    return this.notificationsRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async getUnreadCount() {
    return this.notificationsRepository.count({
      where: { read: false, dismissed: false },
    });
  }

  async markAsRead(id: number) {
    await this.notificationsRepository.update(id, { read: true });
  }

  async markAllAsRead() {
    await this.notificationsRepository.update(
      { read: false, dismissed: false },
      { read: true },
    );
  }

  async dismiss(id: number) {
    await this.notificationsRepository.update(id, { dismissed: true });
  }

  // Alert Rules CRUD
  async getRules() {
    return this.alertRulesRepository.find({ order: { createdAt: 'ASC' } });
  }

  async createRule(data: Partial<AlertRule>) {
    const rule = this.alertRulesRepository.create(data);
    return this.alertRulesRepository.save(rule);
  }

  async updateRule(id: number, data: Partial<AlertRule>) {
    await this.alertRulesRepository.update(id, data);
    return this.alertRulesRepository.findOne({ where: { id } });
  }

  async deleteRule(id: number) {
    return this.alertRulesRepository.delete(id);
  }
}
