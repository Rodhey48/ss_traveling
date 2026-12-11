import ConfirmDialog from '@/components/shared/confirm-dialog';
import Heading from '@/components/shared/heading';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import { usePermission } from '@/hooks/use-permission';
import { OrganizationService } from '@/services/organization.service';
import type { BusinessUnit, Company, CostCenter, ProfitCenter } from '@/types';
import { Briefcase, Building, Layers, TrendingUp } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import BusinessUnitModal from './components/business-unit-modal';
import { BusinessUnitsTab } from './components/business-units-tab';
import { CompanyProfileTab } from './components/company-profile-tab';
import CostCenterModal from './components/cost-center-modal';
import { CostCentersTab } from './components/cost-centers-tab';
import { OrganizationMetrics } from './components/organization-metrics';
import ProfitCenterModal from './components/profit-center-modal';
import { ProfitCentersTab } from './components/profit-centers-tab';

export default function OrganizationPage() {
  const { isCreate, isUpdate, isDelete } = usePermission();
  const { setCompany: setAuthCompany } = useAuth();

  // State Data
  const [company, setCompany] = useState<Company | null>(null);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [profitCenters, setProfitCenters] = useState<ProfitCenter[]>([]);
  const [loading, setLoading] = useState(false);

  // Search & Filter States
  const [buSearchInput, setBuSearchInput] = useState('');
  const [debouncedBuSearch, setDebouncedBuSearch] = useState('');

  const [ccSearchInput, setCcSearchInput] = useState('');
  const [debouncedCcSearch, setDebouncedCcSearch] = useState('');
  const [ccParentFilter, setCcParentFilter] = useState('ALL');

  const [pcSearchInput, setPcSearchInput] = useState('');
  const [debouncedPcSearch, setDebouncedPcSearch] = useState('');
  const [pcBuFilter, setPcBuFilter] = useState('ALL');

  // Modal States
  const [buModalOpen, setBuModalOpen] = useState(false);
  const [selectedBu, setSelectedBu] = useState<BusinessUnit | null>(null);

  const [ccModalOpen, setCcModalOpen] = useState(false);
  const [selectedCc, setSelectedCc] = useState<CostCenter | null>(null);

  const [pcModalOpen, setPcModalOpen] = useState(false);
  const [selectedPc, setSelectedPc] = useState<ProfitCenter | null>(null);

  const [submitting, setSubmitting] = useState(false);

  // Confirm Delete Dialog State
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'business-unit' | 'cost-center' | 'profit-center';
    item: BusinessUnit | CostCenter | ProfitCenter;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Company Form State
  const [companyForm, setCompanyForm] = useState({
    name: '',
    code: '',
    currency: 'IDR',
    timezone: 'Asia/Jakarta',
    phone: '',
    email: '',
    address: '',
    website: '',
  });

  // Debounced search effects (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBuSearch(buSearchInput.trim().toUpperCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [buSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCcSearch(ccSearchInput.trim().toUpperCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [ccSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPcSearch(pcSearchInput.trim().toUpperCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [pcSearchInput]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [compRes, buRes, ccRes, pcRes] = await Promise.all([
        OrganizationService.getCompany(),
        OrganizationService.getBusinessUnits(),
        OrganizationService.getCostCenters(),
        OrganizationService.getProfitCenters(),
      ]);

      if (compRes.status && compRes.data) {
        setCompany(compRes.data);
        setAuthCompany(compRes.data);
        setCompanyForm({
          name: compRes.data.name || '',
          code: compRes.data.code || '',
          currency: compRes.data.currency || 'IDR',
          timezone: compRes.data.timezone || 'Asia/Jakarta',
          phone: compRes.data.phone || '',
          email: compRes.data.email || '',
          address: compRes.data.address || '',
          website: compRes.data.website || '',
        });
      }

      if (buRes.status) setBusinessUnits(buRes.data);
      if (ccRes.status) setCostCenters(ccRes.data);
      if (pcRes.status) setProfitCenters(pcRes.data);
    } catch {
      toast.error('Gagal memuat data struktur organisasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // --- COMPANY HANDLER ---
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setSubmitting(true);
    try {
      const res = await OrganizationService.updateCompany(
        company.id,
        companyForm,
      );
      if (res?.data) {
        setAuthCompany(res.data);
      }
      toast.success('Profil perusahaan berhasil diperbarui');
      fetchAllData();
    } catch {
      toast.error('Gagal memperbarui profil perusahaan');
    } finally {
      setSubmitting(false);
    }
  };

  // --- BU HANDLERS ---
  const handleSaveBu = async (data: Partial<BusinessUnit>) => {
    setSubmitting(true);
    try {
      if (selectedBu) {
        await OrganizationService.updateBusinessUnit(selectedBu.id, data);
        toast.success(`Unit bisnis '${data.name}' berhasil diperbarui`);
      } else {
        await OrganizationService.createBusinessUnit(data);
        toast.success(`Unit bisnis baru '${data.name}' berhasil ditambahkan`);
      }
      setBuModalOpen(false);
      fetchAllData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan unit bisnis',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --- CC HANDLERS ---
  const handleSaveCc = async (data: Partial<CostCenter>) => {
    setSubmitting(true);
    try {
      if (selectedCc) {
        await OrganizationService.updateCostCenter(selectedCc.id, data);
        toast.success(`Cost center '${data.name}' berhasil diperbarui`);
      } else {
        await OrganizationService.createCostCenter(data);
        toast.success(`Cost center baru '${data.name}' berhasil ditambahkan`);
      }
      setCcModalOpen(false);
      fetchAllData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan cost center',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --- PC HANDLERS ---
  const handleSavePc = async (data: Partial<ProfitCenter>) => {
    setSubmitting(true);
    try {
      if (selectedPc) {
        await OrganizationService.updateProfitCenter(selectedPc.id, data);
        toast.success(`Profit center '${data.name}' berhasil diperbarui`);
      } else {
        await OrganizationService.createProfitCenter(data);
        toast.success(`Profit center baru '${data.name}' berhasil ditambahkan`);
      }
      setPcModalOpen(false);
      fetchAllData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan profit center',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --- CONFIRM DELETE HANDLER (Zero Native Alert) ---
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      if (itemToDelete.type === 'business-unit') {
        const bu = itemToDelete.item as BusinessUnit;
        await OrganizationService.removeBusinessUnit(bu.id);
        toast.success(`Unit bisnis '${bu.name}' berhasil dihapus`);
      } else if (itemToDelete.type === 'cost-center') {
        const cc = itemToDelete.item as CostCenter;
        await OrganizationService.removeCostCenter(cc.id);
        toast.success(`Cost center '${cc.name}' berhasil dihapus`);
      } else {
        const pc = itemToDelete.item as ProfitCenter;
        await OrganizationService.removeProfitCenter(pc.id);
        toast.success(`Profit center '${pc.name}' berhasil dihapus`);
      }
      setItemToDelete(null);
      fetchAllData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Gagal menghapus entri');
    } finally {
      setIsDeleting(false);
    }
  };

  // --- FILTERED DATA ---
  const filteredBusinessUnits = useMemo(() => {
    return businessUnits.filter((bu) => {
      if (debouncedBuSearch) {
        const matchCode = bu.code.toUpperCase().includes(debouncedBuSearch);
        const matchName = bu.name.toUpperCase().includes(debouncedBuSearch);
        const matchDesc = (bu.description || '')
          .toUpperCase()
          .includes(debouncedBuSearch);
        if (!matchCode && !matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [businessUnits, debouncedBuSearch]);

  const filteredCostCenters = useMemo(() => {
    return costCenters.filter((cc) => {
      if (ccParentFilter === 'ROOT' && cc.parentId) return false;
      if (
        ccParentFilter !== 'ALL' &&
        ccParentFilter !== 'ROOT' &&
        cc.parentId !== ccParentFilter
      ) {
        return false;
      }
      if (debouncedCcSearch) {
        const matchCode = cc.code.toUpperCase().includes(debouncedCcSearch);
        const matchName = cc.name.toUpperCase().includes(debouncedCcSearch);
        const matchDesc = (cc.description || '')
          .toUpperCase()
          .includes(debouncedCcSearch);
        if (!matchCode && !matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [costCenters, ccParentFilter, debouncedCcSearch]);

  const filteredProfitCenters = useMemo(() => {
    return profitCenters.filter((pc) => {
      if (pcBuFilter !== 'ALL' && pc.businessUnitId !== pcBuFilter) {
        return false;
      }
      if (debouncedPcSearch) {
        const matchCode = pc.code.toUpperCase().includes(debouncedPcSearch);
        const matchName = pc.name.toUpperCase().includes(debouncedPcSearch);
        const matchDesc = (pc.description || '')
          .toUpperCase()
          .includes(debouncedPcSearch);
        if (!matchCode && !matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [profitCenters, pcBuFilter, debouncedPcSearch]);

  return (
    <div className="space-y-6 p-6">
      <Heading
        title="Pengaturan Struktur Organisasi & Dimensi"
        description="Konfigurasi profil entitas hukum perusahaan, unit bisnis operasional, hierarki cost center, dan profit center."
      />

      {/* Dynamic Summary Cards */}
      <OrganizationMetrics
        loading={loading}
        companyName={companyForm.name}
        companyCode={companyForm.code}
        currency={companyForm.currency}
        timezone={companyForm.timezone}
        businessUnitCount={businessUnits.length}
        costCenterCount={costCenters.length}
        profitCenterCount={profitCenters.length}
      />

      <Tabs defaultValue="company" className="space-y-4">
        <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex flex-wrap gap-1 justify-start">
          <TabsTrigger
            value="company"
            className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
          >
            <Building className="h-4 w-4" /> Profil Perusahaan
          </TabsTrigger>
          <TabsTrigger
            value="business-units"
            className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
          >
            <Briefcase className="h-4 w-4" /> Unit Bisnis (
            {businessUnits.length})
          </TabsTrigger>
          <TabsTrigger
            value="cost-centers"
            className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
          >
            <Layers className="h-4 w-4" /> Cost Center ({costCenters.length})
          </TabsTrigger>
          <TabsTrigger
            value="profit-centers"
            className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
          >
            <TrendingUp className="h-4 w-4" /> Profit Center (
            {profitCenters.length})
          </TabsTrigger>
        </TabsList>

        {/* ==================== TAB 1: PROFIL PERUSAHAAN ==================== */}
        <TabsContent value="company">
          <CompanyProfileTab
            loading={loading}
            companyForm={companyForm}
            setCompanyForm={setCompanyForm}
            handleSaveCompany={handleSaveCompany}
            submitting={submitting}
            isUpdate={isUpdate}
          />
        </TabsContent>

        {/* ==================== TAB 2: UNIT BISNIS ==================== */}
        <TabsContent value="business-units">
          <BusinessUnitsTab
            loading={loading}
            buSearchInput={buSearchInput}
            setBuSearchInput={setBuSearchInput}
            filteredBusinessUnits={filteredBusinessUnits}
            isCreate={isCreate}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onAdd={() => {
              setSelectedBu(null);
              setBuModalOpen(true);
            }}
            onEdit={(bu) => {
              setSelectedBu(bu);
              setBuModalOpen(true);
            }}
            onDelete={(bu) =>
              setItemToDelete({ type: 'business-unit', item: bu })
            }
          />
        </TabsContent>

        {/* ==================== TAB 3: COST CENTERS ==================== */}
        <TabsContent value="cost-centers">
          <CostCentersTab
            loading={loading}
            ccSearchInput={ccSearchInput}
            setCcSearchInput={setCcSearchInput}
            ccParentFilter={ccParentFilter}
            setCcParentFilter={setCcParentFilter}
            costCenters={costCenters}
            filteredCostCenters={filteredCostCenters}
            isCreate={isCreate}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onAdd={() => {
              setSelectedCc(null);
              setCcModalOpen(true);
            }}
            onEdit={(cc) => {
              setSelectedCc(cc);
              setCcModalOpen(true);
            }}
            onDelete={(cc) =>
              setItemToDelete({ type: 'cost-center', item: cc })
            }
          />
        </TabsContent>

        {/* ==================== TAB 4: PROFIT CENTERS ==================== */}
        <TabsContent value="profit-centers">
          <ProfitCentersTab
            loading={loading}
            pcSearchInput={pcSearchInput}
            setPcSearchInput={setPcSearchInput}
            pcBuFilter={pcBuFilter}
            setPcBuFilter={setPcBuFilter}
            businessUnits={businessUnits}
            filteredProfitCenters={filteredProfitCenters}
            isCreate={isCreate}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onAdd={() => {
              setSelectedPc(null);
              setPcModalOpen(true);
            }}
            onEdit={(pc) => {
              setSelectedPc(pc);
              setPcModalOpen(true);
            }}
            onDelete={(pc) =>
              setItemToDelete({ type: 'profit-center', item: pc })
            }
          />
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <BusinessUnitModal
        isOpen={buModalOpen}
        onClose={() => setBuModalOpen(false)}
        onSubmit={handleSaveBu}
        item={selectedBu}
        loading={submitting}
      />
      <CostCenterModal
        isOpen={ccModalOpen}
        onClose={() => setCcModalOpen(false)}
        onSubmit={handleSaveCc}
        item={selectedCc}
        costCenters={costCenters}
        loading={submitting}
      />
      <ProfitCenterModal
        isOpen={pcModalOpen}
        onClose={() => setPcModalOpen(false)}
        onSubmit={handleSavePc}
        item={selectedPc}
        businessUnits={businessUnits}
        loading={submitting}
      />

      {/* Confirm Delete Dialog (Zero Native Alert) */}
      <ConfirmDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        title={
          itemToDelete?.type === 'business-unit'
            ? 'Hapus Unit Bisnis Operasional'
            : itemToDelete?.type === 'cost-center'
              ? 'Hapus Pusat Biaya (Cost Center)'
              : 'Hapus Pusat Laba (Profit Center)'
        }
        description={
          itemToDelete?.type === 'business-unit'
            ? `Apakah Anda yakin ingin menghapus unit bisnis '${(itemToDelete?.item as BusinessUnit)?.name}' (${(itemToDelete?.item as BusinessUnit)?.code})?`
            : itemToDelete?.type === 'cost-center'
              ? `Apakah Anda yakin ingin menghapus cost center '${(itemToDelete?.item as CostCenter)?.name}' (${(itemToDelete?.item as CostCenter)?.code})?`
              : `Apakah Anda yakin ingin menghapus profit center '${(itemToDelete?.item as ProfitCenter)?.name}' (${(itemToDelete?.item as ProfitCenter)?.code})?`
        }
        variant="danger"
        confirmText="Hapus Data"
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
