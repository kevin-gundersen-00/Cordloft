import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  let service: JobsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobsService],
    }).compile();

    service = module.get(JobsService);
  });

  it('lists seeded cordage jobs', () => {
    const all = service.findAll();
    expect(all.length).toBeGreaterThanOrEqual(3);
    expect(all.some((job) => job.code === 'CL-101')).toBe(true);
  });

  it('creates a job and normalizes tags', () => {
    const job = service.create({
      code: 'cl-200',
      customer: 'Sam Ortega',
      vessel: 'North Wind',
      lineType: 'mooring',
      spliceType: 'eye',
      diameterMm: 18,
      lengthM: 20,
      dueOn: '2026-09-01',
      tags: ['Club', 'club', 'rush'],
    });

    expect(job.code).toBe('CL-200');
    expect(job.tags).toEqual(['club', 'rush']);
    expect(job.status).toBe('quoted');
  });

  it('rejects duplicate codes', () => {
    expect(() =>
      service.create({
        code: 'CL-101',
        customer: 'Dup',
        vessel: 'X',
        lineType: 'dock',
        spliceType: 'eye',
        diameterMm: 12,
        lengthM: 10,
        dueOn: '2026-09-01',
      }),
    ).toThrow(ConflictException);
  });

  it('advances quoted through delivered', () => {
    const job = service.create({
      code: 'CL-300',
      customer: 'Amina Cole',
      vessel: 'Night Heron',
      lineType: 'anchor',
      spliceType: 'short',
      diameterMm: 14,
      lengthM: 40,
      dueOn: '2026-09-05',
    });

    expect(service.advance(job.id).status).toBe('measuring');
    expect(service.advance(job.id).status).toBe('splicing');
    expect(service.advance(job.id).status).toBe('whipping');
    expect(service.advance(job.id).status).toBe('ready');
    expect(service.advance(job.id).status).toBe('delivered');
    expect(() => service.advance(job.id)).toThrow(BadRequestException);
  });

  it('filters by status and line type', () => {
    const ready = service.findAll({ status: 'ready' });
    expect(ready.every((job) => job.status === 'ready')).toBe(true);

    const dock = service.findAll({ line: 'dock' });
    expect(dock.length).toBeGreaterThanOrEqual(1);
    expect(dock.every((job) => job.lineType === 'dock')).toBe(true);
  });

  it('removes a job', () => {
    const job = service.create({
      code: 'CL-400',
      customer: 'Temp',
      vessel: 'Temp',
      lineType: 'sheet',
      spliceType: 'end',
      diameterMm: 8,
      lengthM: 15,
      dueOn: '2026-09-01',
    });
    service.remove(job.id);
    expect(() => service.findOne(job.id)).toThrow();
  });
});
