import { Body, Controller, Param, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import {
  ControllerDefine,
  PublicBuildingInfoDto,
  PublicCreateAccessRequestDto,
  PublicCreateAccessRequestResponseDto,
} from '@civicozero/shared';
import { BuildingAccessRequestsService } from './building-access-requests.service';

function extractClientIp(req: Request): string | null {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    const first = fwd.split(',')[0];
    return first ? first.trim() : null;
  }
  return req.ip ?? null;
}

@Controller('public/buildings/access-request')
export class BuildingAccessRequestsPublicController {
  constructor(private readonly service: BuildingAccessRequestsService) {}

  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ControllerDefine({
    method: 'GET',
    path: ':token',
    summary: 'get the building info for the access request landing page',
    isPublic: true,
    params: { token: { type: 'string', description: 'building access jwt token' } },
    response: PublicBuildingInfoDto,
    errors: [401, 404],
  })
  async getBuildingInfo(@Param('token') token: string): Promise<PublicBuildingInfoDto> {
    return this.service.getPublicBuildingInfo(token);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 5 } })
  @ControllerDefine({
    method: 'POST',
    path: ':token',
    summary: 'submit a new building access request',
    isPublic: true,
    params: { token: { type: 'string', description: 'building access jwt token' } },
    request: PublicCreateAccessRequestDto,
    response: PublicCreateAccessRequestResponseDto,
    errors: [400, 401, 404],
  })
  async create(
    @Param('token') token: string,
    @Body() dto: PublicCreateAccessRequestDto,
    @Req() req: Request,
  ): Promise<PublicCreateAccessRequestResponseDto> {
    const ip = extractClientIp(req);
    return this.service.createPublic(token, dto, ip);
  }
}
