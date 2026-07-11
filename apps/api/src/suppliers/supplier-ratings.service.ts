import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { SupplierRatingsResponseDto, SupplierRatingItemDto, UpsertSupplierRatingDto } from '@civicozero/shared';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { buildAggregate, condominoCanRate, recomputeSupplierRating } from './supplier-ratings.helpers';

@Injectable()
export class SupplierRatingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getRatings(supplierId: string, user: AuthenticatedUser): Promise<SupplierRatingsResponseDto> {
    const supplier = await this.resolveSupplierForUser(supplierId, user);
    const aggregate = await buildAggregate(this.prisma, supplierId);
    const myRating = await this.prisma.client.supplierRating.findUnique({
      where: { supplierId_userId: { supplierId, userId: user.id } },
      select: { score: true },
    });
    const canVote = await this.canUserVote(supplier.id, user);
    const response: SupplierRatingsResponseDto = {
      aggregate,
      myScore: myRating?.score,
      canVote,
    };
    if (user.role === 'admin' || user.role === 'staff') {
      response.items = await this.listAllRatings(supplierId);
    }
    return response;
  }

  async upsertOwnRating(
    supplierId: string,
    user: AuthenticatedUser,
    dto: UpsertSupplierRatingDto,
  ): Promise<SupplierRatingsResponseDto> {
    const supplier = await this.resolveSupplierForUser(supplierId, user);
    const allowed = await this.canUserVote(supplier.id, user);
    if (!allowed) {
      throw new ForbiddenException('NOT_ALLOWED_TO_RATE');
    }
    if (!Number.isInteger(dto.score) || dto.score < 1 || dto.score > 5) {
      throw new ForbiddenException('INVALID_SCORE');
    }
    await this.prisma.client.supplierRating.upsert({
      where: { supplierId_userId: { supplierId, userId: user.id } },
      create: { supplierId, userId: user.id, score: dto.score },
      update: { score: dto.score },
    });
    await recomputeSupplierRating(this.prisma, supplierId);
    return this.getRatings(supplierId, user);
  }

  async deleteOwnRating(supplierId: string, user: AuthenticatedUser): Promise<SupplierRatingsResponseDto> {
    await this.resolveSupplierForUser(supplierId, user);
    await this.prisma.client.supplierRating.deleteMany({ where: { supplierId, userId: user.id } });
    await recomputeSupplierRating(this.prisma, supplierId);
    return this.getRatings(supplierId, user);
  }

  private async resolveSupplierForUser(
    supplierId: string,
    user: AuthenticatedUser,
  ): Promise<{ id: string; studioId: string }> {
    const supplier = await this.prisma.client.supplier.findUnique({
      where: { id: supplierId },
      select: { id: true, studioId: true, userId: true },
    });
    if (!supplier) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const sameStudio = supplier.studioId === user.studioId;
    const isOwnPortal = supplier.userId === user.id;
    if (!sameStudio && !isOwnPortal) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return { id: supplier.id, studioId: supplier.studioId };
  }

  private async canUserVote(supplierId: string, user: AuthenticatedUser): Promise<boolean> {
    if (user.role === 'admin' || user.role === 'staff') {
      return true;
    }
    if (user.role === 'condomino') {
      return condominoCanRate(this.prisma, supplierId, user.id);
    }
    return false;
  }

  private async listAllRatings(supplierId: string): Promise<SupplierRatingItemDto[]> {
    const ratings = await this.prisma.client.supplierRating.findMany({
      where: { supplierId },
      include: { user: { select: { id: true, firstName: true, lastName: true, role: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return ratings.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: `${r.user.firstName} ${r.user.lastName}`.trim(),
      userRole: r.user.role as Exclude<Role, 'supplier' | 'superuser'>,
      score: r.score,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }
}
