import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Landmark, Wallet } from 'lucide-react';
import Heading from '@/components/shared/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CashBankService } from '@/services/cash-bank.service';
import type { BankAccount, CashAccount } from '@/types';
import { toast } from 'sonner';
import BankStatementView from './components/bank-statement-view';

export default function TreasuryAccountDetailPage() {
  const { accountType, accountId } = useParams<{ accountType: string; accountId: string }>();
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAccounts = async () => {
      setLoading(true);
      try {
        const [cashRes, bankRes] = await Promise.all([
          CashBankService.findAllCashAccounts(),
          CashBankService.findAllBankAccounts(),
        ]);
        setCashAccounts(cashRes?.data || []);
        setBankAccounts(bankRes?.data || []);
      } catch (err: any) {
        toast.error('Gagal memuat rekening', { description: err?.response?.data?.message || err.message });
      } finally {
        setLoading(false);
      }
    };
    loadAccounts();
  }, []);

  const type = accountType === 'CASH' ? 'CASH' : 'BANK';
  const account = useMemo(() => type === 'BANK'
    ? bankAccounts.find((item) => item.id === accountId)
    : cashAccounts.find((item) => item.id === accountId), [type, accountId, bankAccounts, cashAccounts]);

  if (loading) {
    return <div className="space-y-5 p-6"><Skeleton className="h-10 w-72" /><Skeleton className="h-56 w-full" /><Skeleton className="h-80 w-full" /></div>;
  }

  if (!account) {
    return (
      <div className="space-y-5 p-6">
        <Button asChild variant="ghost" className="w-fit gap-2"><Link to="/treasury"><ArrowLeft className="h-4 w-4" /> Kembali ke Treasury</Link></Button>
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Rekening tidak ditemukan atau Anda tidak memiliki akses.</CardContent></Card>
      </div>
    );
  }

  const name = type === 'BANK' ? (account as BankAccount).accountName : (account as CashAccount).name;
  const code = account.code;
  const subline = type === 'BANK'
    ? `${(account as BankAccount).bankName} • ${(account as BankAccount).accountNumberMasked || (account as BankAccount).accountNumber}`
    : `Kas fisik • ${code}`;
  const Icon = type === 'BANK' ? Landmark : Wallet;

  return (
    <div className="space-y-5 p-6">
      <Button asChild variant="ghost" className="-ml-3 w-fit gap-2 text-muted-foreground"><Link to="/treasury"><ArrowLeft className="h-4 w-4" /> Semua rekening</Link></Button>
      <div className="flex items-start gap-3">
        <div className="mt-1 rounded-xl bg-primary/10 p-3 text-primary"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0">
          <Heading title={name} description={`${subline} • ${code}`} />
          <p className="mt-1 text-xs text-muted-foreground">Mutasi diambil dari jurnal Buku Besar yang sudah terposting. Gunakan rentang tanggal untuk meninjau arus rekening.</p>
        </div>
      </div>
      <BankStatementView
        bankAccounts={bankAccounts}
        cashAccounts={cashAccounts}
        selectedAccountId={accountId}
        selectedAccountType={type}
        fixedAccount
      />
    </div>
  );
}
