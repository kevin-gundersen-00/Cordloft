import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateJobDto, UpdateJobDto } from './dto';
import type { JobStatus, LineType, SpliceType } from './job.types';
import { JobsService } from './jobs.service';

@Controller('api/jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  findAll(
    @Query('status') status?: JobStatus,
    @Query('line') line?: LineType,
    @Query('splice') splice?: SpliceType,
    @Query('tag') tag?: string,
    @Query('q') q?: string,
  ) {
    return this.jobsService.findAll({ status, line, splice, tag, q });
  }

  @Post()
  create(@Body() dto: CreateJobDto) {
    return this.jobsService.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    this.jobsService.remove(id);
  }

  @Post(':id/advance')
  advance(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.advance(id);
  }

  @Post(':id/measure')
  startMeasuring(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.startMeasuring(id);
  }

  @Post(':id/splice')
  startSplicing(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.startSplicing(id);
  }

  @Post(':id/whip')
  startWhipping(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.startWhipping(id);
  }

  @Post(':id/ready')
  markReady(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.markReady(id);
  }

  @Post(':id/deliver')
  markDelivered(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.markDelivered(id);
  }
}
