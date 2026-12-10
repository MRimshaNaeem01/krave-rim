import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

@Injectable()
export class AuditLogsService {
  constructor(@InjectModel(AuditLog.name) private model: Model<AuditLogDocument>) {}
  async log(entry: { actorId: string; actorRole: string; action: string; entityType: string; entityId?: string; description?: string }) {
    return this.model.create({ ...entry, actorId: new Types.ObjectId(entry.actorId) });
  }
  async list(limit = 100) { return this.model.find().sort({ createdAt: -1 }).limit(limit).populate('actorId', 'fullName email role'); }
}
