import React, { useState, useEffect, useMemo } from 'react';
import { UserProfile } from '../types';
import { adminUpdateInternProfile } from '../services/dbService';

interface EditInternProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  intern: UserProfile | null;
  adminUser: UserProfile;
  onSuccess: (updatedIntern: UserProfile) => void;
}

const COMMON_BANKS = [
  'Kasikorn Bank (KBANK)',
  'Siam Commercial Bank (SCB)',
  'Bangkok Bank (BBL)',
  'Krungthai Bank (KTB)',
  'TTB Bank (TTB)',
  'Krungsri Bank (BAY)',
];

export const EditInternProfileModal: React.FC<EditInternProfileModalProps> = ({
  isOpen,
  onClose,
  intern,
  adminUser,
  onSuccess,
}) => {
  const [name, setName] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [team, setTeam] = useState<string>('');
  const [internshipPeriod, setInternshipPeriod] = useState<string>('');
  const [bankName, setBankName] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (intern && isOpen) {
      setName(intern.name ?? '');
      setDepartment(intern.department ?? '');
      setTeam(intern.team ?? '');
      setInternshipPeriod(intern.internshipPeriod ?? '');
      setBankName(intern.bankName ?? '');
      setAccountNumber(intern.accountNumber ?? '');
      setReason('');
      setErrorMsg('');
      setIsSubmitting(false);
    }
  }, [intern, isOpen]);

  const changedFields = useMemo(() => {
    if (!intern) return [];
    const diffs: { label: string; before: string; after: string }[] = [];

    const check = (label: string, orig: string | undefined, next: string) => {
      const a = (orig ?? '').trim();
      const b = next.trim();
      if (a !== b) {
        diffs.push({ label, before: a || '—', after: b || '—' });
      }
    };

    check('Full Name', intern.name, name);
    check('Department', intern.department, department);
    check('Team', intern.team, team);
    check('Internship Period', intern.internshipPeriod, internshipPeriod);
    check('Bank Name', intern.bankName, bankName);
    check('Account Number', intern.accountNumber, accountNumber);

    return diffs;
  }, [intern, name, department, team, internshipPeriod, bankName, accountNumber]);

  if (!isOpen || !intern) return null;

  const isAdmin = adminUser.role === 'payroll_admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isAdmin) {
      setErrorMsg('Only Payroll Admins can edit intern profiles.');
      return;
    }

    if (!name.trim()) {
      setErrorMsg('Full Name cannot be empty.');
      return;
    }

    if (changedFields.length === 0) {
      setErrorMsg('No profile changes detected. Modify at least one field before saving.');
      return;
    }

    try {
      setIsSubmitting(true);
      const updated = await adminUpdateInternProfile(
        {
          internId: intern.id,
          name: name.trim(),
          department: department.trim(),
          team: team.trim(),
          internshipPeriod: internshipPeriod.trim(),
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          reason: reason.trim(),
        },
        adminUser
      );

      setIsSubmitting(false);
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      console.error('Error updating intern profile:', err);
      setIsSubmitting(false);
      let friendlyMsg = 'Failed to save intern profile changes to Firestore. Please try again.';
      if (err?.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.error) {
            friendlyMsg = `Firestore write failed: ${parsed.error}`;
          }
        } catch {
          friendlyMsg = err.message;
        }
      }
      setErrorMsg(friendlyMsg);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#041b3c]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#c3c6d6] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#c3c6d6] flex justify-between items-center bg-[#f1f3ff]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#003d9b] text-white flex items-center justify-center shadow-xs shrink-0">
              <span className="material-symbols-outlined text-[20px]">manage_accounts</span>
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-[#041b3c]">Edit Intern Profile</h3>
              <p className="text-[11px] text-[#585f6a]">
                Update directory &amp; payroll details for {intern.name} ({intern.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-full text-[#737685] hover:text-[#041b3c] hover:bg-[#e0e8ff] transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
          {errorMsg && (
            <div className="p-3 bg-[#fee2e2] text-[#b91c1c] rounded-xl border border-[#f87171]/50 font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
              <span className="leading-snug">{errorMsg}</span>
            </div>
          )}

          {/* Intern Summary Strip */}
          <div className="p-3.5 bg-[#f9f9ff] border border-[#c3c6d6]/70 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#003d9b] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {intern.initials || intern.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="font-bold text-[#041b3c] block text-xs truncate">{intern.name}</span>
                <span className="text-[11px] text-[#585f6a] block truncate">{intern.email}</span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-[#585f6a] bg-white px-2 py-1 rounded border border-[#c3c6d6]/60 shrink-0">
              {intern.dailyRateTHB || 400} THB/day
            </span>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-[11px] font-bold text-[#434654] uppercase tracking-wider mb-1">
              Full Name <span className="text-[#b91c1c]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter intern full name"
              required
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#c3c6d6] bg-[#f9f9ff] text-[#041b3c] font-semibold text-xs focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
            />
          </div>

          {/* Department & Team */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-[#434654] uppercase tracking-wider mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Engineering, Design, Marketing"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#c3c6d6] bg-[#f9f9ff] text-[#041b3c] text-xs focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#434654] uppercase tracking-wider mb-1">
                Team
              </label>
              <input
                type="text"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                placeholder="e.g. Frontend, Creative, Operations"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#c3c6d6] bg-[#f9f9ff] text-[#041b3c] text-xs focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
              />
            </div>
          </div>

          {/* Internship Period */}
          <div>
            <label className="block text-[11px] font-bold text-[#434654] uppercase tracking-wider mb-1">
              Internship Period
            </label>
            <input
              type="text"
              value={internshipPeriod}
              onChange={(e) => setInternshipPeriod(e.target.value)}
              placeholder="e.g. Jul 1 - Dec 31, 2026"
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#c3c6d6] bg-[#f9f9ff] text-[#041b3c] text-xs focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
            />
          </div>

          {/* Bank Details Section */}
          <div className="p-3.5 bg-[#f1f3ff]/80 rounded-xl border border-[#c3c6d6]/70 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#003d9b] uppercase tracking-wider">
              <span className="material-symbols-outlined text-[15px]">account_balance</span>
              <span>Bank &amp; Direct Deposit Information</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[#585f6a] uppercase mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Kasikorn Bank (KBANK)"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 rounded-lg border border-[#c3c6d6] bg-white text-[#041b3c] text-xs focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#585f6a] uppercase mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. 702-2-91823-1"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 rounded-lg border border-[#c3c6d6] bg-white text-[#041b3c] text-xs font-mono tracking-wide focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b] outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-[#585f6a] font-semibold mr-0.5">Quick pick:</span>
              {COMMON_BANKS.map((bank) => (
                <button
                  key={bank}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setBankName(bank)}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded border transition-colors cursor-pointer ${
                    bankName === bank
                      ? 'bg-[#003d9b] text-white border-[#003d9b]'
                      : 'bg-white text-[#003d9b] border-[#c3c6d6]/80 hover:bg-[#e0e8ff]'
                  }`}
                >
                  {bank.match(/\(([^)]+)\)/)?.[1] || bank}
                </button>
              ))}
            </div>
          </div>

          {/* Audit Reason (Optional custom note) */}
          <div className="p-3.5 bg-[#fefce8] border border-[#fef08a] rounded-xl space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#854d0e]">
              <span className="material-symbols-outlined text-[16px]">history_edu</span>
              <span>Edit Reason (Audit Trail)</span>
            </div>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note (e.g. Updated bank account number per HR request)"
              disabled={isSubmitting}
              className="w-full px-3 py-2 rounded-lg border border-[#fde047] bg-white text-[#041b3c] text-xs focus:ring-2 focus:ring-[#854d0e]/30 outline-none"
            />
          </div>

          {/* Live Diff Preview */}
          {changedFields.length > 0 && (
            <div className="p-3 bg-[#ecfdf5] rounded-xl border border-[#a7f3d0] space-y-1.5">
              <span className="text-[10px] font-bold text-[#065f46] uppercase tracking-wider block">
                Pending Profile Changes ({changedFields.length})
              </span>
              <div className="space-y-1">
                {changedFields.map((diff) => (
                  <div key={diff.label} className="text-[11px] flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-[#041b3c]">{diff.label}:</span>
                    <span className="text-[#737685] line-through font-mono">{diff.before}</span>
                    <span className="material-symbols-outlined text-[13px] text-[#059669]">arrow_forward</span>
                    <span className="font-bold text-[#065f46] font-mono">{diff.after}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#c3c6d6]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-[#585f6a] hover:bg-[#f1f3ff] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || changedFields.length === 0 || !isAdmin}
              className="px-5 py-2.5 bg-[#003d9b] hover:bg-[#0052cc] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving to Firestore...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>{changedFields.length === 0 ? 'No Changes to Save' : 'Save Profile Changes'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
