import { Controller, Body, Req } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, CreateContactDto } from '@civicozero/shared';
import { ContactService } from './contact.service';

@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @ControllerDefine({
    method: 'POST',
    summary: 'submit contact form',
    isPublic: true,
    request: CreateContactDto,
    errors: [400, 429],
  })
  async submit(@Body() dto: CreateContactDto, @Req() req: Request): Promise<{ message: string }> {
    const ip = req.ip || '0.0.0.0';
    return this.contactService.submit(dto, ip);
  }
}
