import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';
import { ReturnsRepository } from './repositories/returns.repository';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { ReviewReturnRequestDto } from './dto/review-return-request.dto';
import { InspectReturnRequestDto } from './dto/inspect-return-request.dto';

@Injectable()
export class ReturnsService {
  constructor(
    private readonly repo: ReturnsRepository,
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(status?: string) {
    return this.repo.findAll(status);
  }

  async findById(id: string) {
    const returnRequest = await this.repo.findById(id);
    if (!returnRequest) throw new NotFoundException('Return request not found');
    return returnRequest;
  }

  findByOrder(orderId: string) {
    return this.repo.findByOrder(orderId);
  }

  /**
   * Return-window enforcement lives here, not on Order itself, so it can
   * be re-checked per return request and stays config-driven via
   * Setting.returnPeriodDays (Module 16) rather than hardcoded.
   */
  async create(dto: CreateReturnRequestDto, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId && order.userId !== userId) {
      throw new ForbiddenException('This order does not belong to you');
    }

    const settings = await this.prisma.setting.findFirst();
    const returnPeriodDays = settings?.returnPeriodDays ?? 7;
    const deadline = new Date(order.createdAt);
    deadline.setDate(deadline.getDate() + returnPeriodDays);
    if (new Date() > deadline) {
      throw new BadRequestException(
        `The return window (${returnPeriodDays} days) for this order has expired`,
      );
    }

    if (order.shippingStatus !== 'DELIVERED') {
      throw new BadRequestException(
        'Only delivered orders are eligible for returns',
      );
    }

    const orderItemMap = new Map(order.items.map((i) => [i.id, i]));

    for (const item of dto.items) {
      const orderItem = orderItemMap.get(item.orderItemId);
      if (!orderItem) {
        throw new BadRequestException(
          `Order item ${item.orderItemId} does not belong to this order`,
        );
      }

      const alreadyRequested = await this.repo.getAlreadyRequestedQuantity(
        item.orderItemId,
      );
      if (alreadyRequested + item.quantity > orderItem.quantity) {
        throw new BadRequestException(
          `Cannot return ${item.quantity}x "${orderItem.name}" — only ` +
            `${orderItem.quantity - alreadyRequested} unit(s) are eligible ` +
            `(${alreadyRequested} already requested)`,
        );
      }
    }

    const created = await this.repo.create({
      orderId: dto.orderId,
      userId,
      reason: dto.reason,
      items: dto.items,
    });

    await this.auditLogService.log({
      actorId: userId,
      action: 'CREATE',
      entity: 'ReturnRequest',
      entityId: created.id,
      after: { orderId: dto.orderId, itemCount: dto.items.length },
    });

    return created;
  }

  async review(id: string, dto: ReviewReturnRequestDto, actorId?: string) {
    const returnRequest = await this.findById(id);
    if (returnRequest.status !== 'REQUESTED') {
      throw new ConflictException(
        `This return request has already been reviewed (status: ${returnRequest.status})`,
      );
    }
    if (dto.status === 'REJECTED' && !dto.rejectedReason) {
      throw new BadRequestException(
        'rejectedReason is required when rejecting a return request',
      );
    }

    const updated = await this.repo.updateStatus(id, {
      status: dto.status,
      reviewedById: actorId,
      reviewedAt: new Date(),
      rejectedReason: dto.rejectedReason,
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'ReturnRequest',
      entityId: id,
      after: { status: dto.status, rejectedReason: dto.rejectedReason },
    });

    return updated;
  }

  /** Marks the physical package as received back at the warehouse. */
  async markReceived(id: string, actorId?: string) {
    const returnRequest = await this.findById(id);
    if (returnRequest.status !== 'APPROVED') {
      throw new ConflictException(
        `Cannot mark received — return request must be APPROVED first (current: ${returnRequest.status})`,
      );
    }

    const updated = await this.repo.updateStatus(id, { status: 'RECEIVED' });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'ReturnRequest',
      entityId: id,
      after: { status: 'RECEIVED' },
    });

    return updated;
  }

  /**
   * Inspection decides, per line item, whether it's sellable again.
   * Restocked items go back into stock via the same optimistic-lock +
   * StockMovement pattern used everywhere else (catalog, order creation),
   * so the audit trail is consistent no matter which flow moved the stock.
   */
  async inspectAndRestock(
    id: string,
    dto: InspectReturnRequestDto,
    actorId?: string,
  ) {
    const returnRequest = await this.findById(id);
    if (returnRequest.status !== 'RECEIVED') {
      throw new ConflictException(
        `Cannot inspect — return request must be RECEIVED first (current: ${returnRequest.status})`,
      );
    }

    const returnItemMap = new Map(returnRequest.items.map((i) => [i.id, i]));

    let anyRestocked = false;

    await this.prisma.executeInTransaction(async (tx) => {
      for (const inspected of dto.items) {
        const returnItem = returnItemMap.get(inspected.returnItemId);
        if (!returnItem) {
          throw new BadRequestException(
            `Return item ${inspected.returnItemId} does not belong to this return request`,
          );
        }

        await tx.returnItem.update({
          where: { id: inspected.returnItemId },
          data: { restocked: inspected.restocked },
        });

        if (!inspected.restocked) continue;
        anyRestocked = true;

        const orderItem = returnItem.orderItem;
        if (orderItem.variantId) {
          const variant = await tx.productVariant.findUniqueOrThrow({
            where: { id: orderItem.variantId },
          });
          const newStock = variant.stock + returnItem.quantity;

          const result = await tx.productVariant.updateMany({
            where: { id: orderItem.variantId, version: variant.version },
            data: { stock: newStock, version: { increment: 1 } },
          });
          if (result.count === 0) {
            throw new ConflictException(
              'Variant stock was modified concurrently — please retry',
            );
          }

          await tx.stockMovement.create({
            data: {
              variantId: orderItem.variantId,
              type: 'RETURN',
              quantity: returnItem.quantity,
              balanceAfter: newStock,
              referenceId: returnRequest.id,
              reason: `Return restocked — return request ${returnRequest.id}`,
            },
          });
        } else {
          const product = await tx.product.findUniqueOrThrow({
            where: { id: orderItem.productId },
          });
          const newStock = product.stock + returnItem.quantity;

          const result = await tx.product.updateMany({
            where: { id: orderItem.productId, version: product.version },
            data: { stock: newStock, version: { increment: 1 } },
          });
          if (result.count === 0) {
            throw new ConflictException(
              'Product stock was modified concurrently — please retry',
            );
          }
        }
      }
    });

    const updated = await this.repo.updateStatus(id, {
      status: anyRestocked ? 'RESTOCKED' : 'INSPECTED',
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'ReturnRequest',
      entityId: id,
      after: { status: anyRestocked ? 'RESTOCKED' : 'INSPECTED' },
    });

    return updated;
  }
}
