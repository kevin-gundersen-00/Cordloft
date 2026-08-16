import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get()
  root() {
    return {
      service: 'Cordloft',
      version: '1.0.0',
      health: '/health',
      jobs: '/api/jobs',
    };
  }

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'Cordloft',
    };
  }
}
