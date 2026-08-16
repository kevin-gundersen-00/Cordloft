import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { JobStatus, LineType, SpliceType } from './job.types';

const STATUSES = [
  'quoted',
  'measuring',
  'splicing',
  'whipping',
  'ready',
  'delivered',
] as const;
const LINES = ['dock', 'sheet', 'halyard', 'anchor', 'mooring'] as const;
const SPLICES = ['eye', 'end', 'short'] as const;

export class CreateJobDto {
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  code!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  customer!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  vessel!: string;

  @IsIn(LINES)
  lineType!: LineType;

  @IsIn(SPLICES)
  spliceType!: SpliceType;

  @Type(() => Number)
  @IsNumber()
  @Min(4)
  @Max(40)
  diameterMm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  lengthM!: number;

  @IsDateString()
  dueOn!: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: JobStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];
}

export class UpdateJobDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  code?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  customer?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  vessel?: string;

  @IsOptional()
  @IsIn(LINES)
  lineType?: LineType;

  @IsOptional()
  @IsIn(SPLICES)
  spliceType?: SpliceType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(4)
  @Max(40)
  diameterMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  lengthM?: number;

  @IsOptional()
  @IsDateString()
  dueOn?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: JobStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];
}
