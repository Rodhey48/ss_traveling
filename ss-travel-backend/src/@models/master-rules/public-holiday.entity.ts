import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../base.entity';
import { CompanyEntity } from '../organization/company.entity';

export enum PublicHolidayType {
  NATIONAL_HOLIDAY = 'NATIONAL_HOLIDAY',
  JOINT_LEAVE = 'JOINT_LEAVE',
  COMPANY_HOLIDAY = 'COMPANY_HOLIDAY',
  OTHER = 'OTHER',
}

export enum PublicHolidaySource {
  SYNC = 'SYNC',
  MANUAL = 'MANUAL',
}

@Entity('public_holidays')
export class PublicHolidayEntity extends BaseEntity {
  constructor(partial?: Partial<PublicHolidayEntity>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }

  @Column({ type: 'uuid', name: 'company_id', nullable: true })
  companyId?: string;

  @ManyToOne(() => CompanyEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'company_id' })
  company?: CompanyEntity;

  @Index('IDX_public_holidays_date', { unique: true })
  @Column({ type: 'date', name: 'holiday_date', unique: true })
  holidayDate!: string; // Format 'YYYY-MM-DD'

  @Column({ type: 'varchar', length: 150 })
  name!: string; // Misal: 'Hari Raya Idul Fitri 1447 Hijriah'

  @Column({
    type: 'varchar',
    length: 50,
    default: PublicHolidayType.NATIONAL_HOLIDAY,
  })
  type!: PublicHolidayType | string;

  @Column({ type: 'boolean', name: 'is_leave', default: false })
  isLeave!: boolean; // true jika Cuti Bersama

  @Column({
    type: 'varchar',
    length: 30,
    default: PublicHolidaySource.MANUAL,
  })
  source!: PublicHolidaySource | string; // 'SYNC' atau 'MANUAL'

  @Column({ type: 'text', nullable: true })
  description?: string;
}
