import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

export const BUILDING_ACCESS_TOKEN_PURPOSE = 'building-access';
export const BUILDING_ACCESS_TOKEN_EXPIRES_IN = '30d';

interface BuildingAccessTokenPayload {
  purpose: string;
  buildingId: string;
  version: number;
}

interface VerifiedBuildingAccess {
  buildingId: string;
  version: number;
  expiresAt: Date;
}

@Injectable()
export class BuildingAccessTokenService {
  private readonly webBaseUrl: string;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.webBaseUrl = config.getOrThrow<string>('APP_URL');
  }

  buildPublicUrl(token: string): string {
    return `${this.webBaseUrl}/richiesta-accesso/${token}`;
  }

  async sign(buildingId: string, version: number): Promise<{ token: string; expiresAt: Date }> {
    const payload: BuildingAccessTokenPayload = {
      purpose: BUILDING_ACCESS_TOKEN_PURPOSE,
      buildingId,
      version,
    };
    const token = await this.jwt.signAsync(payload, { expiresIn: BUILDING_ACCESS_TOKEN_EXPIRES_IN });
    const decoded: unknown = this.jwt.decode(token);
    const exp = decoded && typeof decoded === 'object' && 'exp' in decoded ? Number(decoded.exp) : null;
    const expiresAt = exp ? new Date(exp * 1000) : new Date(Date.now() + 30 * 24 * 3600 * 1000);
    return { token, expiresAt };
  }

  async verify(token: string): Promise<VerifiedBuildingAccess> {
    const payload = await this.tryVerify(token);
    if (payload.purpose !== BUILDING_ACCESS_TOKEN_PURPOSE || typeof payload.buildingId !== 'string') {
      throw new UnauthorizedException('INVALID_TOKEN');
    }
    const building = await this.prisma.client.building.findUnique({
      where: { id: payload.buildingId },
      select: { id: true, qrTokenVersion: true, isActive: true },
    });
    if (!building || !building.isActive || building.qrTokenVersion !== payload.version) {
      throw new UnauthorizedException('INVALID_TOKEN');
    }
    const exp = (payload as { exp?: number }).exp;
    return {
      buildingId: building.id,
      version: building.qrTokenVersion,
      expiresAt: exp ? new Date(exp * 1000) : new Date(),
    };
  }

  private async tryVerify(token: string): Promise<BuildingAccessTokenPayload> {
    try {
      return await this.jwt.verifyAsync<BuildingAccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('INVALID_TOKEN');
    }
  }
}
