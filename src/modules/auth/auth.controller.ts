import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { Public } from '../../common/decorators/public.decorator';

import { AuthService } from './auth.service';
import { RegisterInitiateDto } from './dto/register-initiate.dto';
import { VerifyRegistrationOtpDto } from './dto/verify-registration-otp.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { CheckUsernameDto } from './dto/check-username.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('register/initiate')
  @ApiOperation({ summary: 'Step 1: Submit email, receive OTP' })
  initiateRegistration(@Body() dto: RegisterInitiateDto) {
    return this.authService.initiateRegistration(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register/verify-otp')
  @ApiOperation({ summary: 'Step 2: Verify OTP, receive registration token' })
  verifyRegistrationOtp(@Body() dto: VerifyRegistrationOtpDto) {
    return this.authService.verifyRegistrationOtp(dto);
  }

  @Public()
  @Post('register/complete')
  @ApiOperation({
    summary: 'Step 3: Complete registration with profile + password',
  })
  completeRegistration(@Body() dto: CompleteRegistrationDto) {
    return this.authService.completeRegistration(dto);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('resend-otp')
  @ApiOperation({ summary: 'Resend an OTP for any purpose' })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.authService.resendOtp(dto.email, dto.purpose);
  }

  @Public()
  @Get('check-username')
  @ApiOperation({ summary: 'Check if a username is available' })
  checkUsername(@Query() query: CheckUsernameDto) {
    return this.authService.checkUsernameAvailability(query.username);
  }
}
