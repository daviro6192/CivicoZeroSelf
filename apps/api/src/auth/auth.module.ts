import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthRoleController } from './auth-role.controller';
import { AuthAccountController } from './auth-account.controller';
import { AuthEmailController } from './auth-email.controller';
import { PasskeyController } from './passkeys/passkey.controller';
import { AuthService } from './auth.service';
import { EmailAccountService } from './email-account.service';
import { TokenService } from './token.service';
import { SessionService } from './session.service';
import { TotpService } from './totp/totp.service';
import { PasskeyService } from './passkeys/passkey.service';
import { AuthProfileService } from './auth-profile.service';
import { PasswordService } from './password.service';
import { TurnstileService } from '../contact/turnstile.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PlanFeatureGuard } from './guards/plan-feature.guard';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '15m') as unknown as number,
          issuer: 'civicozero-api',
          audience: 'civicozero-web',
        },
      }),
    }),
  ],
  controllers: [AuthController, AuthRoleController, AuthAccountController, AuthEmailController, PasskeyController],
  providers: [
    AuthService,
    EmailAccountService,
    TokenService,
    SessionService,
    TotpService,
    PasskeyService,
    AuthProfileService,
    PasswordService,
    TurnstileService,
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PlanFeatureGuard },
  ],
  exports: [AuthService, TokenService, SessionService],
})
export class AuthModule {}
