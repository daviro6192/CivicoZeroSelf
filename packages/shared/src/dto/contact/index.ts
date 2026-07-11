import { FieldDefine } from '../../decorators';

// --- Contact Form ---

export class CreateContactDto {
  @FieldDefine({ description: 'sender full name', minLength: 2, maxLength: 100, example: 'Luca Verdi' })
  name: string;

  @FieldDefine({ description: 'sender email address', format: 'email', example: 'luca.verdi@email.it' })
  email: string;

  @FieldDefine({
    description: 'contact message',
    minLength: 10,
    maxLength: 2000,
    example: 'Vorrei maggiori informazioni sul vostro servizio',
  })
  message: string;

  @FieldDefine({ description: 'cloudflare turnstile token' })
  turnstileToken: string;
}
