import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../base.entity';
import { CompanyEntity } from '../organization/company.entity';
import { AccountEntity } from './account.entity';
import { CostCenterEntity } from '../organization/cost-center.entity';
import { TemplateDocumentType } from './finance.enums';

@Entity('transaction_templates')
export class TransactionTemplateEntity extends BaseEntity {
  constructor(partial?: Partial<TransactionTemplateEntity>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }

  @Column({ type: 'uuid', name: 'company_id', nullable: true })
  companyId?: string;

  @ManyToOne(() => CompanyEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'company_id' })
  company?: CompanyEntity;

  @Index()
  @Column({ type: 'varchar', length: 50, unique: true })
  code!: string; // Misal: AP_WORKSHOP, AP_PAYROLL, BKK_CREW_ADDITIONAL_SPJ, AR_CHARTER

  @Column({ type: 'varchar', length: 150 })
  name!: string; // Misal: 'Bengkel & Sparepart Armada'

  @Index()
  @Column({
    type: 'enum',
    enum: TemplateDocumentType,
    name: 'document_type',
  })
  documentType!: TemplateDocumentType;

  @Column({ type: 'varchar', length: 50, nullable: true })
  category?: string; // Misal: WORKSHOP, PAYROLL, UTILITY, CREW_SPJ, CHARTER, etc.

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'icon_name' })
  iconName?: string; // Misal: 'Wrench', 'Users', 'Bus', 'Ticket', dll.

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'badge_color' })
  badgeColor?: string; // Misal: 'bg-blue-50 text-blue-700 border-blue-200'

  // Akun COA Default (Beban untuk AP/BKK, Pendapatan untuk AR/BKM)
  @Column({ type: 'uuid', nullable: true, name: 'default_account_id' })
  defaultAccountId?: string;

  @ManyToOne(() => AccountEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'default_account_id' })
  defaultAccount?: AccountEntity;

  // Akun Lawan / Offset (Utang untuk AP, Piutang untuk AR)
  @Column({ type: 'uuid', nullable: true, name: 'default_offset_account_id' })
  defaultOffsetAccountId?: string;

  @ManyToOne(() => AccountEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'default_offset_account_id' })
  defaultOffsetAccount?: AccountEntity;

  // Cost Center Default
  @Column({ type: 'uuid', nullable: true, name: 'default_cost_center_id' })
  defaultCostCenterId?: string;

  @ManyToOne(() => CostCenterEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'default_cost_center_id' })
  defaultCostCenter?: CostCenterEntity;

  // 🛡️ Guardrails Dimensi Wajib
  @Column({ type: 'boolean', default: false, name: 'requires_vehicle' })
  requiresVehicle!: boolean;

  @Column({ type: 'boolean', default: false, name: 'requires_trip' })
  requiresTrip!: boolean;

  @Column({ type: 'boolean', default: false, name: 'requires_cost_center' })
  requiresCostCenter!: boolean;

  @Column({
    type: 'boolean',
    default: false,
    name: 'requires_recipient_or_vendor',
  })
  requiresRecipientOrVendor!: boolean;

  // Helper UI & Placeholder
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'line_description_placeholder',
  })
  lineDescriptionPlaceholder?: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'notes_placeholder',
  })
  notesPlaceholder?: string;

  @Column({ type: 'boolean', default: false, name: 'is_system' })
  isSystem!: boolean;

  @Column({ type: 'int', default: 1 })
  sequence!: number;
}
