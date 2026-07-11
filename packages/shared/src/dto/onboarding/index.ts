import { FieldDefine } from '../../decorators';

// --- Onboarding State ---

export class OnboardingStateDto {
  @FieldDefine({ description: 'tour has been completed', type: 'boolean', example: false })
  tourCompleted: boolean;

  @FieldDefine({ description: 'first building created', type: 'boolean', example: false })
  hasBuilding: boolean;

  @FieldDefine({ description: 'first unit created', type: 'boolean', example: false })
  hasUnit: boolean;

  @FieldDefine({ description: 'first condomino created', type: 'boolean', example: false })
  hasCondomino: boolean;

  @FieldDefine({ description: 'condomino invited via email', type: 'boolean', example: false })
  hasInvitedCondomino: boolean;

  @FieldDefine({ description: 'first document uploaded', type: 'boolean', example: false })
  hasDocument: boolean;

  @FieldDefine({ description: 'email templates configured', type: 'boolean', example: false })
  hasConfiguredTemplates: boolean;

  @FieldDefine({ description: 'finance section explored', type: 'boolean', example: false })
  hasExploredFinance: boolean;

  @FieldDefine({ description: 'checklist dismissed by user', type: 'boolean', example: false })
  checklistDismissed: boolean;

  @FieldDefine({ description: 'completed steps count', type: 'number', example: 3 })
  completedSteps: number;

  @FieldDefine({ description: 'total steps count', type: 'number', example: 7 })
  totalSteps: number;
}
