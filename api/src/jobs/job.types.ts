export type JobStatus =
  | 'quoted'
  | 'measuring'
  | 'splicing'
  | 'whipping'
  | 'ready'
  | 'delivered';

export type LineType = 'dock' | 'sheet' | 'halyard' | 'anchor' | 'mooring';

export type SpliceType = 'eye' | 'end' | 'short';

export interface CordageJob {
  id: string;
  code: string;
  customer: string;
  vessel: string;
  lineType: LineType;
  spliceType: SpliceType;
  diameterMm: number;
  lengthM: number;
  dueOn: string;
  status: JobStatus;
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
