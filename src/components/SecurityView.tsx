import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, UserPlus, Users } from 'lucide-react';
import type { TeamMember, UserProfile } from '../shared/schemas.ts';
import { api, ApiClientError } from '../lib/api.ts';

interface SecurityViewProps {
  user: UserProfile;
  token: string;
  onRefreshAudit: () => void;
  onRequireAuth: () => void;
}

export function SecurityView({ user, token, onRefreshAudit, onRequireAuth }: SecurityViewProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<TeamMember | null>(null);
  const [resetTempPassword, setResetTempPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [teamMessage, setTeamMessage] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'staff'>('staff');
  const [addBusy, setAddBusy] = useState(false);

  const loadMembers = useCallback(async () => {
    if (user.role !== 'admin') return;
    setMembersLoading(true);
    setMembersError(null);
    try {
      const res = await api.listUsers(token);
      setMembers(res.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onRequireAuth();
        return;
      }
      setMembersError(err instanceof ApiClientError ? err.message : 'Unable to load team members.');
    } finally {
      setMembersLoading(false);
    }
  }, [user.role, token, onRequireAuth]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordBusy(true);
    try {
      await api.changePassword({ currentPassword, newPassword }, token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Your password has been updated and recorded in the audit log.');
      onRefreshAudit();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401 && err.code !== 'INVALID_CURRENT_PASSWORD') {
        onRequireAuth();
        return;
      }
      setPasswordError(err instanceof ApiClientError ? err.message : 'Unable to update password.');
    } finally {
      setPasswordBusy(false);
    }
  }

  async function handleRoleChange(member: TeamMember, nextRole: 'admin' | 'staff') {
    setTeamMessage(null);
    setMembersError(null);
    try {
      const updated = await api.updateUserRole(member.id, nextRole, token);
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setTeamMessage(`Updated ${updated.name}'s role to ${updated.role}.`);
      onRefreshAudit();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onRequireAuth();
        return;
      }
      setMembersError(err instanceof ApiClientError ? err.message : 'Failed to update role.');
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetBusy(true);
    setMembersError(null);
    setTeamMessage(null);
    try {
      await api.resetUserPassword(resetTarget.id, resetTempPassword, token);
      setTeamMessage(`Password reset for ${resetTarget.name} (${resetTarget.email}).`);
      setResetTarget(null);
      setResetTempPassword('');
      onRefreshAudit();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onRequireAuth();
        return;
      }
      setMembersError(err instanceof ApiClientError ? err.message : 'Failed to reset password.');
    } finally {
      setResetBusy(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setAddBusy(true);
    setMembersError(null);
    setTeamMessage(null);
    try {
      const created = await api.createUser(
        { name: memberName, email: memberEmail, password: memberPassword, role: memberRole },
        token,
      );
      setMembers((prev) => [...prev, created]);
      setMemberName('');
      setMemberEmail('');
      setMemberPassword('');
      setMemberRole('staff');
      setAddOpen(false);
      setTeamMessage(`Added ${created.name} (${created.role}) to your workspace.`);
      onRefreshAudit();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onRequireAuth();
        return;
      }
      setMembersError(err instanceof ApiClientError ? err.message : 'Failed to add team member.');
    } finally {
      setAddBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Team & Account Security
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Active workspace:{' '}
          <span className="font-medium text-slate-900">
            {user.workspaceName || `Workspace #${user.workspaceId}`}
          </span>{' '}
          — data in this workspace is isolated from all other accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Self-Service Password Update */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <KeyRound className="h-4 w-4 text-blue-700" />
            Change Account Password
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Signed in as <span className="font-medium text-slate-800">{user.email}</span> (
            {user.role === 'admin' ? 'Administrator' : 'Staff Operator'}).
          </p>

          {user.id === 0 ? (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              This session is authenticated via server environment passcode (`ADMIN_PASSCODE`).
              Update `ADMIN_PASSCODE` in your hosting environment variables to change it.
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              {passwordError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {passwordSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={passwordBusy}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {passwordBusy ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}
        </section>

        {/* Admin Team Management & Password Recovery */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-blue-700" />
                Workspace Team & Password Recovery
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Administrators can assign roles and issue password resets for team operators.
              </p>
            </div>
            {user.role === 'admin' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddOpen((prev) => !prev);
                    setMembersError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {addOpen ? 'Close' : 'Add Member'}
                </button>
                <button
                  type="button"
                  onClick={loadMembers}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Refresh
                </button>
              </div>
            )}
          </div>

          {user.role !== 'admin' ? (
            <div className="mt-6 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div>
                Team role management and password recovery tools are restricted to Administrator
                accounts. Contact an Administrator if another operator needs a password reset.
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {addOpen && (
                <form
                  onSubmit={handleAddMember}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    Add Operator to {user.workspaceName || 'Your Workspace'}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Full Name"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Work Email"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={memberPassword}
                      onChange={(e) => setMemberPassword(e.target.value)}
                      placeholder="Temporary Password (min 8 chars)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
                    />
                    <select
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value as 'admin' | 'staff')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
                    >
                      <option value="staff">Staff Operator</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddOpen(false)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addBusy}
                      className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {addBusy ? 'Creating...' : 'Create Team Account'}
                    </button>
                  </div>
                </form>
              )}

              {teamMessage && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                  {teamMessage}
                </div>
              )}
              {membersError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {membersError}
                </div>
              )}

              {membersLoading ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : members.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  No registered user accounts in database yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 pr-4">User</th>
                        <th className="px-3 py-2.5">Role</th>
                        <th className="py-2.5 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {members.map((member) => (
                        <tr key={member.id}>
                          <td className="py-3 pr-4">
                            <div className="font-medium text-slate-900">
                              {member.name}
                              {member.id === user.id && (
                                <span className="ml-2 text-xs text-slate-500">(You)</span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">{member.email}</div>
                          </td>
                          <td className="px-3 py-3 text-xs font-semibold">
                            <select
                              aria-label={`Role for ${member.name}`}
                              value={member.role}
                              disabled={member.id === user.id}
                              onChange={(e) =>
                                handleRoleChange(member, e.target.value as 'admin' | 'staff')
                              }
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 disabled:bg-slate-50 disabled:text-slate-500"
                            >
                              <option value="admin">Administrator</option>
                              <option value="staff">Staff Operator</option>
                            </select>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(member);
                                setResetTempPassword('');
                              }}
                              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                            >
                              Reset Password
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {resetTarget && (
                <form
                  onSubmit={handleResetSubmit}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    Set Temporary Password for {resetTarget.name} ({resetTarget.email})
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetTempPassword}
                      onChange={(e) => setResetTempPassword(e.target.value)}
                      placeholder="New temporary password (min 8 chars)"
                      className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={resetBusy}
                      className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {resetBusy ? 'Saving...' : 'Apply Reset'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetTarget(null)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
