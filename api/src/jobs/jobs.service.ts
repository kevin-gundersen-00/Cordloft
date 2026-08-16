import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateJobDto, UpdateJobDto } from './dto';
import type { CordageJob, JobStatus } from './job.types';

const FLOW: Record<JobStatus, JobStatus | null> = {
  quoted: 'measuring',
  measuring: 'splicing',
  splicing: 'whipping',
  whipping: 'ready',
  ready: 'delivered',
  delivered: null,
};

@Injectable()
export class JobsService {
  private readonly jobs = new Map<string, CordageJob>();

  constructor() {
    this.seed();
  }

  findAll(filters?: {
    status?: JobStatus;
    line?: string;
    splice?: string;
    tag?: string;
    q?: string;
  }): CordageJob[] {
    let items = [...this.jobs.values()];

    if (filters?.status) {
      items = items.filter((job) => job.status === filters.status);
    }
    if (filters?.line?.trim()) {
      const line = filters.line.trim().toLowerCase();
      items = items.filter((job) => job.lineType === line);
    }
    if (filters?.splice?.trim()) {
      const splice = filters.splice.trim().toLowerCase();
      items = items.filter((job) => job.spliceType === splice);
    }
    if (filters?.tag?.trim()) {
      const tag = filters.tag.trim().toLowerCase();
      items = items.filter((job) => job.tags.includes(tag));
    }
    if (filters?.q?.trim()) {
      const needle = filters.q.trim().toLowerCase();
      items = items.filter(
        (job) =>
          job.code.toLowerCase().includes(needle) ||
          job.customer.toLowerCase().includes(needle) ||
          job.vessel.toLowerCase().includes(needle) ||
          job.notes.toLowerCase().includes(needle),
      );
    }

    return items.sort(
      (a, b) => a.dueOn.localeCompare(b.dueOn) || a.code.localeCompare(b.code),
    );
  }

  findOne(id: string): CordageJob {
    return this.requireJob(id);
  }

  create(dto: CreateJobDto): CordageJob {
    const code = dto.code.trim().toUpperCase();
    this.ensureUniqueCode(code);

    const now = new Date().toISOString();
    const job: CordageJob = {
      id: randomUUID(),
      code,
      customer: dto.customer.trim(),
      vessel: dto.vessel.trim(),
      lineType: dto.lineType,
      spliceType: dto.spliceType,
      diameterMm: dto.diameterMm,
      lengthM: dto.lengthM,
      dueOn: dto.dueOn,
      status: dto.status ?? 'quoted',
      notes: (dto.notes ?? '').trim(),
      tags: this.normalizeTags(dto.tags),
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(job.id, job);
    return job;
  }

  update(id: string, dto: UpdateJobDto): CordageJob {
    const existing = this.requireJob(id);
    const code = dto.code ? dto.code.trim().toUpperCase() : existing.code;
    if (code !== existing.code) {
      this.ensureUniqueCode(code, id);
    }

    const updated: CordageJob = {
      ...existing,
      code,
      customer: dto.customer?.trim() ?? existing.customer,
      vessel: dto.vessel?.trim() ?? existing.vessel,
      lineType: dto.lineType ?? existing.lineType,
      spliceType: dto.spliceType ?? existing.spliceType,
      diameterMm: dto.diameterMm ?? existing.diameterMm,
      lengthM: dto.lengthM ?? existing.lengthM,
      dueOn: dto.dueOn ?? existing.dueOn,
      status: dto.status ?? existing.status,
      notes: dto.notes !== undefined ? dto.notes.trim() : existing.notes,
      tags: dto.tags !== undefined ? this.normalizeTags(dto.tags) : existing.tags,
      updatedAt: new Date().toISOString(),
    };
    this.jobs.set(id, updated);
    return updated;
  }

  remove(id: string): void {
    if (!this.jobs.delete(id)) {
      throw new NotFoundException(`Job ${id} not found`);
    }
  }

  startMeasuring(id: string): CordageJob {
    return this.transition(id, 'quoted', 'measuring');
  }

  startSplicing(id: string): CordageJob {
    return this.transition(id, 'measuring', 'splicing');
  }

  startWhipping(id: string): CordageJob {
    return this.transition(id, 'splicing', 'whipping');
  }

  markReady(id: string): CordageJob {
    return this.transition(id, 'whipping', 'ready');
  }

  markDelivered(id: string): CordageJob {
    return this.transition(id, 'ready', 'delivered');
  }

  advance(id: string): CordageJob {
    const job = this.requireJob(id);
    const next = FLOW[job.status];
    if (!next) {
      throw new BadRequestException(`Job is already ${job.status}`);
    }
    return this.transition(id, job.status, next);
  }

  private transition(id: string, from: JobStatus, to: JobStatus): CordageJob {
    const job = this.requireJob(id);
    if (job.status !== from) {
      throw new BadRequestException(
        `Job must be ${from} before moving to ${to}`,
      );
    }
    const updated: CordageJob = {
      ...job,
      status: to,
      updatedAt: new Date().toISOString(),
    };
    this.jobs.set(id, updated);
    return updated;
  }

  private requireJob(id: string): CordageJob {
    const job = this.jobs.get(id);
    if (!job) {
      throw new NotFoundException(`Job ${id} not found`);
    }
    return job;
  }

  private ensureUniqueCode(code: string, exceptId?: string): void {
    for (const job of this.jobs.values()) {
      if (job.code === code && job.id !== exceptId) {
        throw new ConflictException(`Job code '${code}' already exists`);
      }
    }
  }

  private normalizeTags(tags?: string[]): string[] {
    if (!tags?.length) {
      return [];
    }
    const cleaned = new Set<string>();
    for (const tag of tags) {
      const value = tag.trim().toLowerCase();
      if (value) {
        cleaned.add(value);
      }
    }
    return [...cleaned];
  }

  private seed(): void {
    this.create({
      code: 'CL-101',
      customer: 'Harbor Marina',
      vessel: 'Tide Runner',
      lineType: 'dock',
      spliceType: 'eye',
      diameterMm: 16,
      lengthM: 12,
      dueOn: '2026-08-22',
      status: 'splicing',
      notes: 'Double braid; match existing thimbles.',
      tags: ['marina', 'rush'],
    });
    this.create({
      code: 'CL-102',
      customer: 'Nora Ellis',
      vessel: 'Skiff Lark',
      lineType: 'sheet',
      spliceType: 'end',
      diameterMm: 10,
      lengthM: 18,
      dueOn: '2026-08-28',
      status: 'quoted',
      notes: 'Soft hand preferred; navy cover.',
      tags: ['sailing'],
    });
    this.create({
      code: 'CL-103',
      customer: 'Civic Yacht Club',
      vessel: 'Committee Boat',
      lineType: 'halyard',
      spliceType: 'eye',
      diameterMm: 12,
      lengthM: 28,
      dueOn: '2026-08-18',
      status: 'ready',
      notes: 'Whip with waxed twine; label port/starboard.',
      tags: ['club', 'pair'],
    });
  }
}
