import { Button } from '@/components/ui/button';
import type { Coordinator, CoordinatorFeeRule } from '@/types';
import { Compass, Users } from 'lucide-react';
import React from 'react';
import { CoordinatorRulesSubtab } from './coordinator-rules-subtab';
import { MasterCoordinatorsSubtab } from './master-coordinators-subtab';

interface CoordinatorsTabProps {
  coordSubTab: 'master' | 'rules';
  setCoordSubTab: (tab: 'master' | 'rules') => void;
  coordinators: Coordinator[];
  coordinatorFees: CoordinatorFeeRule[];
  loading: boolean;
  masterCoordSearch: string;
  setMasterCoordSearch: (val: string) => void;
  masterCoordTypeFilter: 'ALL' | 'INDIVIDUAL' | 'ORGANIZATION';
  setMasterCoordTypeFilter: (val: 'ALL' | 'INDIVIDUAL' | 'ORGANIZATION') => void;
  filteredMasterCoordinators: Coordinator[];
  coordOriginFilter: string;
  setCoordOriginFilter: (val: string) => void;
  coordDestinationFilter: string;
  setCoordDestinationFilter: (val: string) => void;
  coordStatusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  setCoordStatusFilter: (val: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  isCoordFilterActive: boolean;
  handleResetCoordFilters: () => void;
  filteredCoordinators: CoordinatorFeeRule[];
  isUpdate: boolean;
  isDelete: boolean;
  onEditCoordinator: (c: Coordinator) => void;
  onDeleteCoordinator: (c: Coordinator) => void;
  onEditFee: (rule: CoordinatorFeeRule) => void;
  onDeleteFee: (rule: CoordinatorFeeRule) => void;
}

export const CoordinatorsTab: React.FC<CoordinatorsTabProps> = ({
  coordSubTab,
  setCoordSubTab,
  coordinators,
  coordinatorFees,
  loading,
  masterCoordSearch,
  setMasterCoordSearch,
  masterCoordTypeFilter,
  setMasterCoordTypeFilter,
  filteredMasterCoordinators,
  coordOriginFilter,
  setCoordOriginFilter,
  coordDestinationFilter,
  setCoordDestinationFilter,
  coordStatusFilter,
  setCoordStatusFilter,
  isCoordFilterActive,
  handleResetCoordFilters,
  filteredCoordinators,
  isUpdate,
  isDelete,
  onEditCoordinator,
  onDeleteCoordinator,
  onEditFee,
  onDeleteFee,
}) => {
  return (
    <div className="space-y-4 pt-1">
      {/* Subtab Segmented Switcher */}
      <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-2">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-zinc-800">
          <Button
            size="sm"
            variant={coordSubTab === 'master' ? 'default' : 'ghost'}
            onClick={() => setCoordSubTab('master')}
            className={`h-7.5 text-xs font-semibold gap-1.5 rounded-lg ${
              coordSubTab === 'master'
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Daftar Master Koordinator ({coordinators.length})
          </Button>
          <Button
            size="sm"
            variant={coordSubTab === 'rules' ? 'default' : 'ghost'}
            onClick={() => setCoordSubTab('rules')}
            className={`h-7.5 text-xs font-semibold gap-1.5 rounded-lg ${
              coordSubTab === 'rules'
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Aturan Tarif Fee per Rute ({coordinatorFees.length})
          </Button>
        </div>

        <div className="text-xs text-muted-foreground hidden sm:block">
          {coordSubTab === 'master'
            ? 'Kelola data PIC mitra eksternal, nomor WhatsApp, dan rekening bank transfer'
            : 'Aturan otomatisasi tarif fee per lembar tiket penumpang di SPJ'}
        </div>
      </div>

      {coordSubTab === 'master' ? (
        <MasterCoordinatorsSubtab
          loading={loading}
          masterCoordSearch={masterCoordSearch}
          setMasterCoordSearch={setMasterCoordSearch}
          masterCoordTypeFilter={masterCoordTypeFilter}
          setMasterCoordTypeFilter={setMasterCoordTypeFilter}
          filteredMasterCoordinators={filteredMasterCoordinators}
          isUpdate={isUpdate}
          isDelete={isDelete}
          onEdit={onEditCoordinator}
          onDelete={onDeleteCoordinator}
        />
      ) : (
        <CoordinatorRulesSubtab
          loading={loading}
          coordOriginFilter={coordOriginFilter}
          setCoordOriginFilter={setCoordOriginFilter}
          coordDestinationFilter={coordDestinationFilter}
          setCoordDestinationFilter={setCoordDestinationFilter}
          coordStatusFilter={coordStatusFilter}
          setCoordStatusFilter={setCoordStatusFilter}
          isCoordFilterActive={isCoordFilterActive}
          handleResetCoordFilters={handleResetCoordFilters}
          filteredCoordinators={filteredCoordinators}
          isUpdate={isUpdate}
          isDelete={isDelete}
          onEdit={onEditFee}
          onDelete={onDeleteFee}
        />
      )}
    </div>
  );
};
