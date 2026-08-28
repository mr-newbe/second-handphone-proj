import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from './access-token.guard';
import { AuthService } from './auth.service';
import { AuthenticatedRequest } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: '계정 생성' })
  @ApiCreatedResponse({ description: '계정과 로그인 토큰 생성 완료' })
  register(@Body() dto: RegisterDto) { return this.authService.register(dto); }

  @Post('login')
  @ApiOperation({ summary: '로그인' })
  @ApiOkResponse({ description: '로그인 성공' })
  login(@Body() dto: LoginDto) { return this.authService.login(dto); }

  @Post('refresh')
  @ApiOperation({ summary: 'Access Token 갱신과 Refresh Token 교체' })
  refresh(@Body() dto: RefreshTokenDto) { return this.authService.refresh(dto); }

  @Post('logout')
  @ApiOperation({ summary: '로그아웃과 Refresh Token 폐기' })
  logout(@Body() dto: RefreshTokenDto) { return this.authService.logout(dto); }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '현재 로그인 사용자 조회' })
  me(@Req() request: AuthenticatedRequest) { return this.authService.me(request.user.sub); }
}
