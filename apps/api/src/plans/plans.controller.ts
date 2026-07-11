import { Controller, Param, Body } from '@nestjs/common';
import { ControllerDefine, PlanResponseDto, CreatePlanDto, UpdatePlanDto } from '@civicozero/shared';
import { PlansService } from './plans.service';

@Controller()
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'plans',
    summary: 'list public plans',
    isPublic: true,
    response: PlanResponseDto,
  })
  async listPublic(): Promise<PlanResponseDto[]> {
    return this.plansService.listPublic();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'admin/plans',
    summary: 'list all plans (super-admin)',
    roles: ['superuser'],
    response: PlanResponseDto,
  })
  async listAll(): Promise<PlanResponseDto[]> {
    return this.plansService.listAll();
  }

  @ControllerDefine({
    method: 'POST',
    path: 'admin/plans',
    summary: 'create a new plan (super-admin)',
    roles: ['superuser'],
    request: CreatePlanDto,
    response: PlanResponseDto,
    errors: [400],
  })
  async create(@Body() dto: CreatePlanDto): Promise<PlanResponseDto> {
    return this.plansService.create(dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'admin/plans/:id',
    summary: 'update a plan (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'plan id' } },
    request: UpdatePlanDto,
    response: PlanResponseDto,
    errors: [404],
  })
  async update(@Param('id') id: string, @Body() dto: UpdatePlanDto): Promise<PlanResponseDto> {
    return this.plansService.update(id, dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'admin/plans/:id',
    summary: 'delete a plan (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'plan id' } },
    errors: [400, 404],
  })
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    await this.plansService.remove(id);
    return { message: 'Plan deleted' };
  }
}
